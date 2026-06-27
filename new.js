/*
 * Safe math expression evaluator — replaces eval() to prevent arbitrary
 * code execution.  Supports +, -, *, /, decimals, parentheses, unary minus.
 */

(function () {
  var display = document.getElementById("display");

  document.querySelector(".calculator").addEventListener("click", function (e) {
    var btn = e.target;
    if (btn.tagName !== "INPUT" || btn.type !== "button") return;

    var action = btn.getAttribute("data-action");
    var append = btn.getAttribute("data-append");

    if (action === "clear") {
      display.value = "";
    } else if (action === "delete") {
      display.value = display.value.toString().slice(0, -1);
    } else if (action === "evaluate") {
      display.value = safeEval(display.value);
    } else if (append !== null) {
      display.value += append;
    }
  });
})();

/*
 * Safe math expression evaluator.
 */
function safeEval(expr) {
  var tokens = tokenize(expr);
  if (tokens === null) return "Error";
  var result = parseExpression(tokens, { pos: 0 });
  if (result === null || result.ctx.pos !== tokens.length) return "Error";
  return result.value;
}

function tokenize(expr) {
  var tokens = [];
  var i = 0;
  while (i < expr.length) {
    var ch = expr[i];
    if (ch === " ") {
      i++;
      continue;
    }
    if ("+-*/().".indexOf(ch) !== -1) {
      if ((ch >= "0" && ch <= "9") || ch === ".") {
        // handled below
      } else {
        tokens.push(ch);
        i++;
        continue;
      }
    }
    if ((ch >= "0" && ch <= "9") || ch === ".") {
      var num = "";
      var dotCount = 0;
      while (i < expr.length && ((expr[i] >= "0" && expr[i] <= "9") || expr[i] === ".")) {
        if (expr[i] === ".") dotCount++;
        if (dotCount > 1) return null;
        num += expr[i];
        i++;
      }
      tokens.push(parseFloat(num));
      continue;
    }
    return null; // invalid character
  }
  return tokens;
}

function parseExpression(tokens, ctx) {
  var left = parseTerm(tokens, ctx);
  if (left === null) return null;
  while (ctx.pos < tokens.length && (tokens[ctx.pos] === "+" || tokens[ctx.pos] === "-")) {
    var op = tokens[ctx.pos];
    ctx.pos++;
    var right = parseTerm(tokens, ctx);
    if (right === null) return null;
    if (op === "+") left.value += right.value;
    else left.value -= right.value;
  }
  return left;
}

function parseTerm(tokens, ctx) {
  var left = parseFactor(tokens, ctx);
  if (left === null) return null;
  while (ctx.pos < tokens.length && (tokens[ctx.pos] === "*" || tokens[ctx.pos] === "/")) {
    var op = tokens[ctx.pos];
    ctx.pos++;
    var right = parseFactor(tokens, ctx);
    if (right === null) return null;
    if (op === "*") left.value *= right.value;
    else {
      if (right.value === 0) return null;
      left.value /= right.value;
    }
  }
  return left;
}

function parseFactor(tokens, ctx) {
  if (ctx.pos >= tokens.length) return null;
  // Unary minus
  if (tokens[ctx.pos] === "-") {
    ctx.pos++;
    var factor = parseFactor(tokens, ctx);
    if (factor === null) return null;
    factor.value = -factor.value;
    return factor;
  }
  // Parenthesized expression
  if (tokens[ctx.pos] === "(") {
    ctx.pos++;
    var result = parseExpression(tokens, ctx);
    if (result === null || ctx.pos >= tokens.length || tokens[ctx.pos] !== ")") return null;
    ctx.pos++;
    return result;
  }
  // Number
  if (typeof tokens[ctx.pos] === "number") {
    var val = tokens[ctx.pos];
    ctx.pos++;
    return { value: val, ctx: ctx };
  }
  return null;
}
