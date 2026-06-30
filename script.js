(function () {
  "use strict";

  const displayEl = document.getElementById("display");
  const expressionEl = document.getElementById("expression");
  const keypad = document.querySelector(".keypad");

  const MAX_DISPLAY_LENGTH = 14;

  let currentValue = "0";
  let storedValue = null;
  let pendingOperator = null;
  let shouldResetDisplay = false;

  function formatNumber(value) {
    if (!Number.isFinite(value)) return "Error";

    const str = String(value);
    if (str.length <= MAX_DISPLAY_LENGTH) {
      return str.includes(".") ? trimTrailingZeros(str) : str;
    }

    const abs = Math.abs(value);
    if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
      return value.toExponential(6).replace(/\.?0+e/, "e");
    }

    const rounded = parseFloat(value.toPrecision(MAX_DISPLAY_LENGTH));
    const result = String(rounded);
    return result.includes(".") ? trimTrailingZeros(result) : result;
  }

  function trimTrailingZeros(str) {
    return str.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  }

  function parseDisplay() {
    return parseFloat(currentValue);
  }

  function updateDisplay() {
    displayEl.textContent = currentValue;
  }

  function updateExpression(text) {
    if (text) {
      expressionEl.textContent = text;
      expressionEl.classList.add("visible");
    } else {
      expressionEl.textContent = "";
      expressionEl.classList.remove("visible");
    }
  }

  function highlightOperator(op) {
    keypad.querySelectorAll(".btn-op").forEach((btn) => {
      btn.classList.toggle("active", op && btn.dataset.value === op);
    });
  }

  function clearAll() {
    currentValue = "0";
    storedValue = null;
    pendingOperator = null;
    shouldResetDisplay = false;
    updateExpression("");
    highlightOperator(null);
    updateDisplay();
  }

  function inputDigit(digit) {
    if (shouldResetDisplay) {
      currentValue = digit;
      shouldResetDisplay = false;
    } else if (currentValue === "0") {
      currentValue = digit;
    } else if (currentValue.length < MAX_DISPLAY_LENGTH) {
      currentValue += digit;
    }
    updateDisplay();
  }

  function inputDecimal() {
    if (shouldResetDisplay) {
      currentValue = "0.";
      shouldResetDisplay = false;
    } else if (!currentValue.includes(".")) {
      currentValue += ".";
    }
    updateDisplay();
  }

  function toggleSign() {
    if (currentValue === "0" || currentValue === "Error") return;

    currentValue = currentValue.startsWith("-")
      ? currentValue.slice(1)
      : "-" + currentValue;

    updateDisplay();
  }

  function inputPercent() {
    if (currentValue === "Error") return;

    const value = parseDisplay() / 100;
    currentValue = formatNumber(value);
    updateDisplay();
  }

  function compute(a, b, operator) {
    switch (operator) {
      case "+":
        return a + b;
      case "−":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        if (b === 0) return NaN;
        return a / b;
      default:
        return b;
    }
  }

  function setOperator(operator) {
    const current = parseDisplay();

    if (storedValue !== null && pendingOperator && !shouldResetDisplay) {
      const result = compute(storedValue, current, pendingOperator);
      if (!Number.isFinite(result)) {
        currentValue = "Error";
        storedValue = null;
        pendingOperator = null;
        updateExpression("");
        highlightOperator(null);
        updateDisplay();
        return;
      }
      storedValue = result;
      currentValue = formatNumber(result);
    } else {
      storedValue = current;
    }

    pendingOperator = operator;
    shouldResetDisplay = true;
    highlightOperator(operator);
    updateExpression(`${formatNumber(storedValue)} ${operator}`);
    updateDisplay();
  }

  function calculate() {
    if (storedValue === null || !pendingOperator) return;

    const result = compute(storedValue, parseDisplay(), pendingOperator);

    updateExpression(
      `${formatNumber(storedValue)} ${pendingOperator} ${currentValue} =`
    );

    if (!Number.isFinite(result)) {
      currentValue = "Error";
      storedValue = null;
      pendingOperator = null;
    } else {
      currentValue = formatNumber(result);
      storedValue = null;
      pendingOperator = null;
    }

    shouldResetDisplay = true;
    highlightOperator(null);
    updateDisplay();
  }

  function deleteLastChar() {
    if (currentValue === "Error") {
      clearAll();
      return;
    }

    if (shouldResetDisplay) return;

    if (currentValue.length <= 1 || (currentValue.length === 2 && currentValue.startsWith("-"))) {
      currentValue = "0";
    } else {
      currentValue = currentValue.slice(0, -1);
    }

    updateDisplay();
  }

  function handleAction(action, value) {
    if (currentValue === "Error" && action !== "clear") {
      return;
    }

    switch (action) {
      case "clear":
        clearAll();
        break;
      case "digit":
        inputDigit(value);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "toggle-sign":
        toggleSign();
        break;
      case "percent":
        inputPercent();
        break;
      case "operator":
        setOperator(value);
        break;
      case "equals":
        calculate();
        break;
    }
  }

  keypad.addEventListener("click", (event) => {
    const btn = event.target.closest(".btn");
    if (!btn) return;

    handleAction(btn.dataset.action, btn.dataset.value);
  });

  const keyMap = {
    "0": ["digit", "0"],
    "1": ["digit", "1"],
    "2": ["digit", "2"],
    "3": ["digit", "3"],
    "4": ["digit", "4"],
    "5": ["digit", "5"],
    "6": ["digit", "6"],
    "7": ["digit", "7"],
    "8": ["digit", "8"],
    "9": ["digit", "9"],
    ".": ["decimal"],
    ",": ["decimal"],
    "+": ["operator", "+"],
    "-": ["operator", "−"],
    "*": ["operator", "×"],
    "/": ["operator", "÷"],
    Enter: ["equals"],
    "=": ["equals"],
    Backspace: ["backspace"],
    Escape: ["clear"],
    Delete: ["clear"],
  };

  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const mapping = keyMap[event.key];
    if (!mapping) return;

    event.preventDefault();

    const [action, value] = mapping;

    if (action === "backspace") {
      deleteLastChar();
      return;
    }

    handleAction(action, value);
  });

  // Initialize display
  updateDisplay();
})();
