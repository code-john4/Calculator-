(function () {
  var display = document.forms[0].display;

  function appendToDisplay(value) {
    display.value += value;
  }

  function clearDisplay() {
    display.value = '';
  }

  function deleteLast() {
    display.value = display.value.toString().slice(0, -1);
  }

  function calculate() {
    try {
      display.value = eval(display.value);
    } catch (e) {
      display.value = 'Error';
    }
  }

  document.querySelector('.calculator').addEventListener('click', function (e) {
    var btn = e.target;
    if (btn.tagName !== 'INPUT' || btn.type !== 'button') return;

    var action = btn.getAttribute('data-action');

    if (action === 'clear') {
      clearDisplay();
    } else if (action === 'delete') {
      deleteLast();
    } else if (action === 'calculate') {
      calculate();
    } else if (action === 'append') {
      appendToDisplay(btn.value);
    }
  });
})();
