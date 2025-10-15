// ...existing code...
const display = document.querySelector("#display");
const buttons = document.querySelectorAll(".btn");

let expr = ""; // expresión completa mostrada y evaluada

function updateDisplay(value) {
    display.value = String(value === "" ? "0" : value);
}

function formatResult(num) {
    if (!isFinite(num)) return "Error";
    // mostrar entero si es entero, sino limitar a 10 decimales y quitar ceros finales
    const rounded = Math.round((num + Number.EPSILON) * 1e10) / 1e10;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-12) return String(Math.round(rounded));
    return String(rounded).replace(/(?:\.0+|(\.\d+?)0+)$/, "$1");
}

function isOperator(ch) {
    return ch === "+" || ch === "-" || ch === "x" || ch === "*" || ch === "/" || ch === "÷";
}

function evaluateExpression(s) {
    if (!s) return 0;
    // normalizar símbolos
    s = s.replace(/×/g, "x").replace(/÷/g, "/").replace(/\s+/g, "");
    // tokenizar con soporte para signo negativo (unario)
    const tokens = [];
    let i = 0;
    while (i < s.length) {
        const ch = s[i];
        if (ch === "+" || ch === "x" || ch === "*" || ch === "/" ) {
            tokens.push(ch);
            i++;
            continue;
        }
        if (ch === "-") {
            // si es inicio o viene después de operador, es parte del número (unario)
            if (tokens.length === 0 || isOperator(tokens[tokens.length - 1])) {
                // parse number with leading -
                let j = i + 1;
                let num = "-";
                while (j < s.length && /[0-9.]/.test(s[j])) {
                    num += s[j++];
                }
                // si no hay dígitos después del -, tratarlo como operador
                if (num === "-") {
                    tokens.push("-");
                    i++;
                } else {
                    tokens.push(num);
                    i = j;
                }
            } else {
                tokens.push("-");
                i++;
            }
            continue;
        }
        // número (enteros o decimales)
        if (/[0-9.]/.test(ch)) {
            let j = i;
            let num = "";
            while (j < s.length && /[0-9.]/.test(s[j])) {
                num += s[j++];
            }
            tokens.push(num);
            i = j;
            continue;
        }
        // carácter inválido -> error
        return NaN;
    }

    // quitar operador final si existe
    if (tokens.length && isOperator(tokens[tokens.length - 1])) tokens.pop();

    // shunting-yard -> RPN
    const outQueue = [];
    const opStack = [];
    const prec = { "+": 1, "-": 1, "x": 2, "*": 2, "/": 2 };
    for (const t of tokens) {
        if (!isOperator(t)) {
            outQueue.push(t);
        } else {
            while (opStack.length && isOperator(opStack[opStack.length - 1]) &&
                prec[opStack[opStack.length - 1]] >= prec[t]) {
                outQueue.push(opStack.pop());
            }
            opStack.push(t);
        }
    }
    while (opStack.length) outQueue.push(opStack.pop());

    // evaluar RPN
    const stack = [];
    for (const t of outQueue) {
        if (!isOperator(t)) {
            stack.push(Number(t));
        } else {
            const b = stack.pop();
            const a = stack.pop();
            if (a === undefined || b === undefined) return NaN;
            let res = 0;
            if (t === "+" ) res = a + b;
            if (t === "-" ) res = a - b;
            if (t === "x" || t === "*" ) res = a * b;
            if (t === "/") {
                if (b === 0) return NaN;
                res = a / b;
            }
            stack.push(res);
        }
    }
    if (stack.length !== 1) return NaN;
    return stack[0];
}

buttons.forEach((button) => {
    button.addEventListener("click", () => {
        const value = button.getAttribute("data-value");

        if (value === "C") {
            expr = "";
            updateDisplay("0");
            return;
        }

        if (value === "Back") {
            expr = expr.slice(0, -1);
            updateDisplay(expr === "" ? "0" : expr);
            return;
        }

        if (value === "=") {
            if (expr === "") return;
            const result = evaluateExpression(expr);
            if (!isFinite(result) || isNaN(result)) {
                expr = "";
                updateDisplay("Error");
                return;
            }
            expr = formatResult(result);
            updateDisplay(expr);
            return;
        }

        // punto decimal: evitar múltiples puntos en el número actual
        if (value === ".") {
            // encontrar la porción del último número
            let lastNumber = "";
            for (let i = expr.length - 1; i >= 0; i--) {
                if (/[0-9.]/.test(expr[i])) lastNumber = expr[i] + lastNumber;
                else break;
            }
            if (lastNumber.includes(".")) return; // ya tiene punto
            // si no hay número o el último carácter es operador, añadir "0."
            if (lastNumber === "") {
                expr += "0.";
            } else {
                expr += ".";
            }
            updateDisplay(expr);
            return;
        }

        // operadores
        if (["+", "-", "x", "/", "*"].includes(value)) {
            if (expr === "" && value !== "-") return; // no empezar con +, x, /
            // si último carácter es operador, reemplazar (permitir cambiar operador)
            if (expr.length > 0 && isOperator(expr[expr.length - 1])) {
                // permitir cambiar a signo negativo si es apropiado (ej: 5 * -3)
                if (value === "-" && expr[expr.length - 1] !== "-") {
                    expr += "-";
                } else {
                    // reemplazar último operador por el nuevo
                    expr = expr.slice(0, -1) + value;
                }
            } else {
                expr += value;
            }
            updateDisplay(expr);
            return;
        }

        // dígitos
        if (/[0-9]/.test(value)) {
            expr += value;
            updateDisplay(expr);
            return;
        }
    });
});

// inicializar display
updateDisplay("0");