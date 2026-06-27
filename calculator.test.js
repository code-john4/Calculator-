const Calculator = require('./calculator');

// ---------------------------------------------------------------------------
// append
// ---------------------------------------------------------------------------
describe('Calculator.append', () => {
  it('appends a digit to an empty string', () => {
    expect(Calculator.append('', '5')).toBe('5');
  });

  it('appends a digit to an existing value', () => {
    expect(Calculator.append('12', '3')).toBe('123');
  });

  it('appends an operator', () => {
    expect(Calculator.append('12', '+')).toBe('12+');
  });

  it('appends "00" for the double-zero button', () => {
    expect(Calculator.append('1', '00')).toBe('100');
  });

  it('appends a decimal point', () => {
    expect(Calculator.append('3', '.')).toBe('3.');
  });
});

// ---------------------------------------------------------------------------
// clear
// ---------------------------------------------------------------------------
describe('Calculator.clear', () => {
  it('returns an empty string', () => {
    expect(Calculator.clear()).toBe('');
  });
});

// ---------------------------------------------------------------------------
// deleteLast
// ---------------------------------------------------------------------------
describe('Calculator.deleteLast', () => {
  it('removes the last character', () => {
    expect(Calculator.deleteLast('123')).toBe('12');
  });

  it('returns empty string when one character remains', () => {
    expect(Calculator.deleteLast('5')).toBe('');
  });

  it('handles empty string gracefully', () => {
    expect(Calculator.deleteLast('')).toBe('');
  });

  it('removes the last character of a decimal expression', () => {
    expect(Calculator.deleteLast('3.14')).toBe('3.1');
  });

  it('removes a trailing operator', () => {
    expect(Calculator.deleteLast('12+')).toBe('12');
  });

  it('works when given a number instead of a string', () => {
    expect(Calculator.deleteLast(456)).toBe('45');
  });
});

// ---------------------------------------------------------------------------
// evaluate – arithmetic operations
// ---------------------------------------------------------------------------
describe('Calculator.evaluate', () => {
  describe('basic operations', () => {
    it('adds two numbers', () => {
      expect(Calculator.evaluate('2+3')).toBe('5');
    });

    it('subtracts two numbers', () => {
      expect(Calculator.evaluate('10-4')).toBe('6');
    });

    it('multiplies two numbers', () => {
      expect(Calculator.evaluate('6*7')).toBe('42');
    });

    it('divides two numbers', () => {
      expect(Calculator.evaluate('20/5')).toBe('4');
    });
  });

  describe('decimal arithmetic', () => {
    it('adds decimals', () => {
      expect(Calculator.evaluate('1.5+2.3')).toBe('3.8');
    });

    it('multiplies decimals', () => {
      expect(Calculator.evaluate('2.5*4')).toBe('10');
    });

    it('divides resulting in a decimal', () => {
      expect(Calculator.evaluate('7/2')).toBe('3.5');
    });
  });

  describe('chained operations', () => {
    it('evaluates a chain of additions', () => {
      expect(Calculator.evaluate('1+2+3+4')).toBe('10');
    });

    it('respects operator precedence (multiply before add)', () => {
      expect(Calculator.evaluate('2+3*4')).toBe('14');
    });

    it('respects operator precedence (divide before subtract)', () => {
      expect(Calculator.evaluate('10-6/3')).toBe('8');
    });

    it('evaluates mixed operations', () => {
      expect(Calculator.evaluate('2+3*4-5/5')).toBe('13');
    });
  });

  describe('edge cases', () => {
    it('returns empty string for empty input', () => {
      expect(Calculator.evaluate('')).toBe('');
    });

    it('returns "Error" for an invalid expression', () => {
      expect(Calculator.evaluate('+')).toBe('Error');
    });

    it('returns "Error" for malformed expression', () => {
      expect(Calculator.evaluate('2++3')).toBe('Error');
    });

    it('returns "Error" for non-numeric text', () => {
      expect(Calculator.evaluate('abc')).toBe('Error');
    });

    it('evaluates a single number', () => {
      expect(Calculator.evaluate('42')).toBe('42');
    });

    it('handles division by zero (returns Infinity)', () => {
      expect(Calculator.evaluate('1/0')).toBe('Infinity');
    });

    it('handles negative results', () => {
      expect(Calculator.evaluate('3-10')).toBe('-7');
    });

    it('evaluates zero', () => {
      expect(Calculator.evaluate('0')).toBe('0');
    });

    it('returns "Error" when expression evaluates to undefined', () => {
      expect(Calculator.evaluate('void 0')).toBe('Error');
    });
  });
});

// ---------------------------------------------------------------------------
// isValidInput
// ---------------------------------------------------------------------------
describe('Calculator.isValidInput', () => {
  it.each(['0','1','2','3','4','5','6','7','8','9'])(
    'accepts digit %s', (d) => {
      expect(Calculator.isValidInput(d)).toBe(true);
    }
  );

  it.each(['+','-','*','/'])(
    'accepts operator %s', (op) => {
      expect(Calculator.isValidInput(op)).toBe(true);
    }
  );

  it('accepts decimal point', () => {
    expect(Calculator.isValidInput('.')).toBe(true);
  });

  it('rejects letters', () => {
    expect(Calculator.isValidInput('a')).toBe(false);
  });

  it('rejects special characters', () => {
    expect(Calculator.isValidInput('#')).toBe(false);
  });

  it('rejects multi-character strings', () => {
    expect(Calculator.isValidInput('12')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(Calculator.isValidInput('')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// endsWithOperator
// ---------------------------------------------------------------------------
describe('Calculator.endsWithOperator', () => {
  it.each(['+','-','*','/'])(
    'returns true when expression ends with %s', (op) => {
      expect(Calculator.endsWithOperator('5' + op)).toBe(true);
    }
  );

  it('returns false when expression ends with a digit', () => {
    expect(Calculator.endsWithOperator('5+3')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(Calculator.endsWithOperator('')).toBe(false);
  });

  it('returns false when expression ends with a dot', () => {
    expect(Calculator.endsWithOperator('3.')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// formatResult
// ---------------------------------------------------------------------------
describe('Calculator.formatResult', () => {
  it('formats an integer', () => {
    expect(Calculator.formatResult(42)).toBe('42');
  });

  it('formats a float and trims trailing zeros', () => {
    expect(Calculator.formatResult(3.10)).toBe('3.1');
  });

  it('formats a string-number', () => {
    expect(Calculator.formatResult('7.500')).toBe('7.5');
  });

  it('returns non-numeric strings as-is', () => {
    expect(Calculator.formatResult('Error')).toBe('Error');
  });

  it('formats zero', () => {
    expect(Calculator.formatResult(0)).toBe('0');
  });

  it('formats negative numbers', () => {
    expect(Calculator.formatResult(-3.20)).toBe('-3.2');
  });

  it('handles very small decimals', () => {
    expect(Calculator.formatResult(0.000001)).toBe('0.000001');
  });

  it('handles large numbers', () => {
    expect(Calculator.formatResult(1000000)).toBe('1000000');
  });
});

// ---------------------------------------------------------------------------
// Integration-style: simulating a sequence of button presses
// ---------------------------------------------------------------------------
describe('Calculator integration: button-press sequences', () => {
  it('calculates 7 + 8 = 15', () => {
    let display = Calculator.clear();
    display = Calculator.append(display, '7');
    display = Calculator.append(display, '+');
    display = Calculator.append(display, '8');
    expect(Calculator.evaluate(display)).toBe('15');
  });

  it('calculates 9 * 6 then deletes last and types 5 = 45', () => {
    let display = Calculator.clear();
    display = Calculator.append(display, '9');
    display = Calculator.append(display, '*');
    display = Calculator.append(display, '6');
    display = Calculator.deleteLast(display);
    display = Calculator.append(display, '5');
    expect(Calculator.evaluate(display)).toBe('45');
  });

  it('clears mid-expression and starts fresh', () => {
    let display = Calculator.append('', '5');
    display = Calculator.append(display, '+');
    display = Calculator.clear();
    display = Calculator.append(display, '3');
    expect(Calculator.evaluate(display)).toBe('3');
  });

  it('handles 00 button for entering hundreds', () => {
    let display = Calculator.clear();
    display = Calculator.append(display, '1');
    display = Calculator.append(display, '00');
    expect(Calculator.evaluate(display)).toBe('100');
  });

  it('handles decimal arithmetic via button sequence', () => {
    let display = Calculator.clear();
    display = Calculator.append(display, '3');
    display = Calculator.append(display, '.');
    display = Calculator.append(display, '5');
    display = Calculator.append(display, '+');
    display = Calculator.append(display, '1');
    display = Calculator.append(display, '.');
    display = Calculator.append(display, '5');
    expect(Calculator.evaluate(display)).toBe('5');
  });

  it('delete on empty display stays empty', () => {
    let display = Calculator.clear();
    display = Calculator.deleteLast(display);
    expect(display).toBe('');
  });
});
