/**
 * Calculator module — exposes pure functions for each calculator operation
 * so they can be unit-tested independently of the DOM.
 */

const Calculator = {
  /**
   * Append a character (digit or operator) to the current expression.
   * @param {string} current - current display value
   * @param {string} char - character to append
   * @returns {string} updated display value
   */
  append(current, char) {
    return current + char;
  },

  /**
   * Clear the display (AC).
   * @returns {string} empty string
   */
  clear() {
    return '';
  },

  /**
   * Delete the last character from the display (DE).
   * @param {string} current - current display value
   * @returns {string} display value with last character removed
   */
  deleteLast(current) {
    return current.toString().slice(0, -1);
  },

  /**
   * Evaluate the mathematical expression shown on the display.
   * Returns the result as a string, or an error message on failure.
   * @param {string} expression - mathematical expression
   * @returns {string} result of evaluation
   */
  evaluate(expression) {
    if (expression === '') {
      return '';
    }
    try {
      const result = Function('"use strict"; return (' + expression + ')')();
      if (result === undefined || result === null) {
        return 'Error';
      }
      return String(result);
    } catch {
      return 'Error';
    }
  },

  /**
   * Validate whether a character is an allowed calculator input.
   * @param {string} char
   * @returns {boolean}
   */
  isValidInput(char) {
    return /^[0-9+\-*/.]$/.test(char);
  },

  /**
   * Check whether the expression ends with an operator.
   * Useful for preventing double-operator entry.
   * @param {string} expression
   * @returns {boolean}
   */
  endsWithOperator(expression) {
    return /[+\-*/]$/.test(expression);
  },

  /**
   * Format a numeric result for display (trim trailing zeros for decimals).
   * @param {string|number} value
   * @returns {string}
   */
  formatResult(value) {
    const num = Number(value);
    if (Number.isNaN(num)) {
      return String(value);
    }
    if (Number.isInteger(num)) {
      return String(num);
    }
    return String(parseFloat(num.toPrecision(12)));
  },
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Calculator;
}
