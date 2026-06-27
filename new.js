(function () {
  var display = document.forms[0].display;

  function isValidExpression(expr) {
    return /^[\d+\-*/. ]+$/.test(expr);
  }

  function safeEvaluate(expr) {
    if (!expr || expr.trim() === "") {
      throw new Error("Empty expression");
    }

    if (!isValidExpression(expr)) {
      throw new Error("Invalid characters in expression");
    }

    // Detect division by zero patterns (e.g. /0, / 0, /00, /0.0)
    if (/\/\s*0+(\.0+)?\s*(?=[+\-*/]|$)/.test(expr)) {
      throw new Error("Division by zero");
    }

    var result;
    try {
      result = Function('"use strict"; return (' + expr + ")")();
    } catch (e) {
      throw new Error("Malformed expression");
    }

    if (typeof result !== "number" || !isFinite(result)) {
      throw new Error("Invalid result");
    }

    return result;
  }

  function appendToDisplay(value) {
    var current = display.value;

    // Prevent consecutive operators
    if (/[+\-*/.]$/.test(current) && /^[+*/.]$/.test(value)) {
      return;
    }

    // Prevent leading operators (except minus for negative numbers)
    if (current === "" && /^[+*/.]$/.test(value)) {
      return;
    }

    display.value += value;
  }

  function clearDisplay() {
    display.value = "";
  }

  function deleteLast() {
    display.value = display.value.toString().slice(0, -1);
  }

  function calculate() {
    try {
      display.value = safeEvaluate(display.value);
    } catch (e) {
      var msg = e.message;
      display.value = "Error: " + msg;
      setTimeout(function () {
        display.value = "";
      }, 1500);
    }
  }

  window.calcAppend = appendToDisplay;
  window.calcClear = clearDisplay;
  window.calcDelete = deleteLast;
  window.calcEvaluate = calculate;
})();
