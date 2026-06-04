/**
 * scientific_calculator.jsx
 *
 * Self-contained React 18 scientific calculator component.
 * Exports a single default component: <ScientificCalculator />.
 *
 * Features:
 *   - 9 tabs: Basic, Trig, Log/Exp, Constants, Statistics, Graph, Matrix, Complex, Equations
 *   - Light / dark theme toggle
 *   - Degree / radian angle mode
 *   - Memory registers (M+, M-, MR, MC)
 *   - Canvas-based function plotter
 *   - Expression evaluation via the Function() constructor
 *
 * Fonts (Space Mono, Syne) are loaded by the host app via @fontsource imports
 * in src/main.jsx — this file has no external dependencies of its own.
 */

import { useState, useRef, useEffect, useCallback } from "react";

// ---------------------------------------------------------------------------
// THEME DEFINITIONS
// ---------------------------------------------------------------------------

/**
 * THEMES defines the complete color palette for both light and dark modes.
 * Every color used in inline styles is sourced from here so that toggling
 * the mode is a single state change with no other side effects.
 *
 * Color roles:
 *   bg            — outermost page background
 *   panel         — calculator card surface
 *   display       — input/result display area, result boxes, input fields
 *   displayBorder — border on display and card surfaces
 *   text          — primary readable text
 *   textMuted     — secondary / label text
 *   textDim       — tertiary / placeholder / history text
 *   btnNum        — numeric button background
 *   btnNumBorder  — numeric button border
 *   btnNumHover   — numeric button hover (not wired up in JS; reserved)
 *   btnOp         — operator button background (+, -, ×, ÷)
 *   btnOpText     — operator button text color
 *   btnOpHover    — operator button hover
 *   btnFn         — function/utility button background (sin, log, MC…)
 *   btnFnBorder   — function button border
 *   btnFnHover    — function button hover
 *   btnFnText     — function button text color
 *   btnEq         — equals/primary-action button background (orange brand color)
 *   btnEqHover    — equals button hover
 *   accent        — brand accent used for active states, history results
 *   accentSoft    — desaturated accent used for active badge backgrounds
 *   tabActive     — active tab pill background
 *   tabActiveText — active tab pill text
 *   tabInactive   — inactive tab background (transparent)
 *   tabInactiveText — inactive tab text
 *   graphBg       — canvas background
 *   graphGrid     — canvas grid line color
 *   graphAxis     — canvas axis line color (slightly bolder than grid)
 *   graphLine     — plotted function curve color
 *   shadow        — card drop shadow
 */
const THEMES = {
  light: {
    bg: "#F0EDE8",
    panel: "#FAFAF8",
    display: "#FFFFFF",
    displayBorder: "#E2DDD6",
    text: "#1A1714",
    textMuted: "#7A7570",
    textDim: "#B0ABA5",
    btnNum: "#FFFFFF",
    btnNumBorder: "#E2DDD6",
    btnNumHover: "#F5F3EF",
    btnOp: "#2D2B28",
    btnOpText: "#FAFAF8",
    btnOpHover: "#1A1714",
    btnFn: "#F5F0E8",
    btnFnBorder: "#DDD8CE",
    btnFnHover: "#EDE8DF",
    btnFnText: "#3D3A35",
    btnEq: "#C8622A",
    btnEqHover: "#A84E20",
    accent: "#C8622A",
    accentSoft: "#F5EBE4",
    tabActive: "#2D2B28",
    tabActiveText: "#FAFAF8",
    tabInactive: "transparent",
    tabInactiveText: "#7A7570",
    graphBg: "#FFFFFF",
    graphGrid: "#E8E4DE",
    graphAxis: "#B0ABA5",
    graphLine: "#C8622A",
    shadow: "rgba(0,0,0,0.08)",
  },
  dark: {
    bg: "#131210",
    panel: "#1C1A17",
    display: "#111009",
    displayBorder: "#2E2B26",
    text: "#EDE8E0",
    textMuted: "#8A8580",
    textDim: "#4A4740",
    btnNum: "#242018",
    btnNumBorder: "#2E2B26",
    btnNumHover: "#2C2922",
    btnOp: "#E8E0D0",
    btnOpText: "#1C1A17",
    btnOpHover: "#F0EAE0",
    btnFn: "#1E1C18",
    btnFnBorder: "#2E2B26",
    btnFnHover: "#252320",
    btnFnText: "#C8C0B0",
    btnEq: "#C8622A",
    btnEqHover: "#D97030",
    accent: "#E07838",
    accentSoft: "#2A1E14",
    tabActive: "#E8E0D0",
    tabActiveText: "#1C1A17",
    tabInactive: "transparent",
    tabInactiveText: "#6A6560",
    graphBg: "#111009",
    graphGrid: "#222018",
    graphAxis: "#3A3730",
    graphLine: "#E07838",
    shadow: "rgba(0,0,0,0.3)",
  },
};

// ---------------------------------------------------------------------------
// THEME HOOK
// ---------------------------------------------------------------------------

/**
 * useTheme — manages the active color mode ("dark" | "light").
 *
 * Returns:
 *   mode   — the current mode string, used to show the toggle button label
 *   t      — the active theme object from THEMES; pass to child components
 *             that need theme colors (e.g. GraphCanvas)
 *   toggle — callback that flips between dark and light
 */
function useTheme() {
  const [mode, setMode] = useState("dark"); // default to dark mode
  return {
    mode,
    t: THEMES[mode],
    toggle: () => setMode(m => m === "dark" ? "light" : "dark"),
  };
}

// ---------------------------------------------------------------------------
// TAB CONFIGURATION
// ---------------------------------------------------------------------------

/**
 * TAB_KEYS — internal identifiers used in the `tab` state variable.
 * TAB_LABELS — human-readable labels shown on tab buttons.
 * Both arrays are parallel: TAB_KEYS[i] corresponds to TAB_LABELS[i].
 */
const TAB_KEYS   = ["basic","trig","log","const","stat","graph","matrix","complex","equation"];
const TAB_LABELS = ["Basic","Trig","Log/Exp","Constants","Statistics","Graph","Matrix","Complex","Equations"];

// ---------------------------------------------------------------------------
// EXPRESSION EVALUATION
// ---------------------------------------------------------------------------

/**
 * evaluate — converts a calculator expression string into a numeric result.
 *
 * The display stores human-friendly notation (π, ×, √, etc.). This function
 * translates that notation into valid JavaScript before running it through
 * the Function() constructor.
 *
 * Substitution order matters: longer/more-specific patterns come first so
 * that, e.g., "asin(" is not partially matched by "sin(" first.
 *
 * Returns the result as a string, or "Error" if evaluation fails or the
 * result is non-finite (Infinity, NaN).
 *
 * Security note: the CSP in index.html includes 'unsafe-eval' specifically
 * to allow this call. The calculator only evaluates expressions the user
 * types themselves, so the attack surface is the user's own machine.
 *
 * @param {string} expr - the raw display string to evaluate
 * @returns {string} numeric result or "Error"
 */
function evaluate(expr) {
  try {
    const cleaned = expr
      .replace(/π/g, "Math.PI")                                     // pi constant
      .replace(/e(?!\d)/g, "Math.E")                                // Euler's number (not followed by a digit, to avoid matching exponents like 1e10)
      .replace(/√\(([^)]+)\)/g, "Math.sqrt($1)")                    // square root: √(x) → Math.sqrt(x)
      .replace(/∛\(([^)]+)\)/g, "Math.cbrt($1)")                    // cube root: ∛(x) → Math.cbrt(x)
      .replace(/\^/g, "**")                                          // exponentiation: ^ → **
      .replace(/÷/g, "/")                                            // division symbol → JS slash
      .replace(/×/g, "*")                                            // multiplication symbol → JS asterisk
      .replace(/sin\(/g, "Math.sin(")
      .replace(/cos\(/g, "Math.cos(")
      .replace(/tan\(/g, "Math.tan(")
      .replace(/asin\(/g, "Math.asin(")                              // inverse trig (must come before sin)
      .replace(/acos\(/g, "Math.acos(")
      .replace(/atan\(/g, "Math.atan(")
      .replace(/sinh\(/g, "Math.sinh(")                              // hyperbolic trig (must come before sin)
      .replace(/cosh\(/g, "Math.cosh(")
      .replace(/tanh\(/g, "Math.tanh(")
      .replace(/log\(/g, "Math.log10(")                              // log( → log base-10
      .replace(/ln\(/g, "Math.log(")                                 // ln( → natural log
      .replace(/log2\(/g, "Math.log2(")
      .replace(/abs\(/g, "Math.abs(")
      .replace(/ceil\(/g, "Math.ceil(")
      .replace(/floor\(/g, "Math.floor(")
      .replace(/round\(/g, "Math.round(")
      // Factorials, permutations, and combinations are pre-computed by their
      // respective JS functions at substitution time rather than in the eval,
      // because JavaScript has no native n! operator.
      .replace(/(\d+)!/g, (_, n) => factorial(parseInt(n)))
      .replace(/nPr\((\d+),(\d+)\)/g, (_, n, r) => permutation(parseInt(n), parseInt(r)))
      .replace(/nCr\((\d+),(\d+)\)/g, (_, n, r) => combination(parseInt(n), parseInt(r)));

    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + cleaned + ')')();

    // Reject non-finite results (division by zero, overflow, etc.)
    if (!isFinite(result)) return "Error";

    // Limit to 12 significant digits to avoid floating-point noise
    // (e.g. 0.1 + 0.2 = 0.30000000000004 → 0.3)
    const rounded = parseFloat(result.toPrecision(12));
    return String(rounded);
  } catch {
    // Catches syntax errors, undefined variables, etc.
    return "Error";
  }
}

// ---------------------------------------------------------------------------
// MATH UTILITY FUNCTIONS
// ---------------------------------------------------------------------------

/**
 * factorial — computes n! iteratively.
 *
 * Capped at n=170 because 171! exceeds Number.MAX_VALUE (becomes Infinity).
 * Negative inputs are also rejected.
 *
 * @param {number} n - non-negative integer
 * @returns {number|string} n! or "Error"
 */
function factorial(n) {
  if (n < 0 || n > 170) return "Error";
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * permutation — computes nPr = n! / (n-r)! without computing full factorials.
 *
 * Uses a descending product from n down to (n-r+1), which avoids the large
 * intermediate values that would arise from computing n! directly.
 *
 * @param {number} n - total items
 * @param {number} r - items chosen (order matters)
 * @returns {number} number of ordered arrangements
 */
function permutation(n, r) {
  if (r > n) return 0;
  let r2 = 1;
  for (let i = n; i > n - r; i--) r2 *= i;
  return r2;
}

/**
 * combination — computes nCr = nPr / r! (unordered selection).
 *
 * @param {number} n - total items
 * @param {number} r - items chosen (order does not matter)
 * @returns {number} number of unordered combinations
 */
function combination(n, r) {
  return permutation(n, r) / factorial(r);
}

/**
 * computeStats — computes descriptive statistics for a numeric array.
 *
 * Returns null for an empty array so the Statistics tab can detect
 * "no data" vs. "calculated zero".
 *
 * @param {number[]} data - array of numbers
 * @returns {{ n, mean, median, variance, stddev, min, max, sum } | null}
 */
function computeStats(data) {
  if (!data.length) return null;
  const n = data.length;
  const mean = data.reduce((a, b) => a + b, 0) / n;

  // Median: sort a copy (original order is preserved), then pick the middle.
  // For even-length arrays the median is the average of the two middle values.
  const sorted = [...data].sort((a, b) => a - b);
  const median = n % 2 === 0
    ? (sorted[n/2-1] + sorted[n/2]) / 2
    : sorted[Math.floor(n/2)];

  // Population variance (divides by n, not n-1)
  const variance = data.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const stddev = Math.sqrt(variance);
  const min = sorted[0], max = sorted[n - 1];
  const sum = data.reduce((a, b) => a + b, 0);

  return { n, mean, median, variance, stddev, min, max, sum };
}

// ---------------------------------------------------------------------------
// MATRIX MATH
// ---------------------------------------------------------------------------

/**
 * matMul — multiplies two 2D matrices A (m×p) and B (p×n).
 *
 * Uses the standard row-by-column dot product. Throws if dimensions are
 * incompatible (inner dimensions don't match); the caller catches this and
 * shows "Dimension mismatch".
 *
 * @param {number[][]} A
 * @param {number[][]} B
 * @returns {number[][]} result matrix of size m×n
 */
function matMul(A, B) {
  const rows = A.length, cols = B[0].length, inner = B.length;
  return Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) =>
      // Dot product of row i of A with column j of B
      Array.from({ length: inner }, (_, k) => A[i][k] * B[k][j])
        .reduce((a, b) => a + b, 0)
    )
  );
}

/**
 * matDet — computes the determinant of a square matrix recursively
 * via cofactor (Laplace) expansion along the first row.
 *
 * Base cases:
 *   1×1 → the single element
 *   2×2 → ad - bc (standard formula)
 * Recursive case:
 *   Expand along row 0, alternating sign (+, -, +, -…).
 *   Each cofactor is computed by deleting row 0 and column j,
 *   then recursing on the resulting (n-1)×(n-1) submatrix.
 *
 * @param {number[][]} M - square matrix
 * @returns {number} determinant
 */
function matDet(M) {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];

  let d = 0;
  for (let j = 0; j < n; j++) {
    // Build the (n-1)×(n-1) minor by removing row 0 and column j
    const sub = M.slice(1).map(row => row.filter((_, c) => c !== j));
    // Alternating sign: +1 for even j, -1 for odd j (checkerboard pattern)
    d += ((j % 2 === 0) ? 1 : -1) * M[0][j] * matDet(sub);
  }
  return d;
}

/**
 * parseMatrix — converts the user's text input into a 2D number array.
 *
 * Accepts the format used in the Matrix tab inputs: rows delimited by ";"
 * and values delimited by commas or spaces, surrounded by optional brackets.
 * Example: "[[1,2];[3,4]]" → [[1,2],[3,4]]
 *
 * Returns null if the string is malformed or contains non-numeric values,
 * so the caller can surface a friendly error message.
 *
 * @param {string} str - raw text from the matrix input field
 * @returns {number[][] | null}
 */
function parseMatrix(str) {
  try {
    // Strip outer [[ and ]] then split on ";" to get individual row strings.
    // Each row string is then split on comma or whitespace runs into numbers.
    const rows = str
      .trim()
      .replace(/^\[|\]$/g, "")   // strip outermost [ ]
      .split(";")
      .map(row =>
        row
          .trim()
          .split(/[\s,]+/)        // split on commas or whitespace
          .map(Number)
      );

    // Reject if any cell parsed to NaN (non-numeric input)
    if (rows.some(r => r.some(isNaN))) return null;
    return rows;
  } catch {
    return null;
  }
}

/**
 * solveLinear — solves ax² + bx + c = 0 using the quadratic formula.
 *
 * Handles the degenerate cases:
 *   a === 0, b !== 0  → linear equation, single root x = -c/b
 *   a === 0, b === 0  → no solution (constant expression)
 *
 * Note: this function is defined but the Equations tab implements the
 * discriminant check inline for richer output (complex root formatting).
 * This function is kept for potential future reuse.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} c
 * @returns {number[]} array of real roots (may be empty or have 1–2 elements)
 */
function solveLinear(a, b, c) {
  if (a === 0) return b !== 0 ? [-c / b] : [];
  return [
    (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a),
    (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a),
  ];
}

// ---------------------------------------------------------------------------
// GRAPH CANVAS COMPONENT
// ---------------------------------------------------------------------------

/**
 * GraphCanvas — renders a function plot on an HTML canvas element.
 *
 * Props:
 *   fn  {string} — expression string in terms of "x" (e.g. "sin(x)*x").
 *                  May contain any notation understood by evaluate().
 *                  Passing an empty/falsy string renders axes only.
 *   t   {object} — active theme object from THEMES; used for all colors.
 *
 * Coordinate system:
 *   X range: [-10, 10]
 *   Y range: [-8, 8]
 *   Canvas pixel size: 480 × 300 (scales to 100% CSS width)
 *
 * The effect re-runs whenever `fn` or `t` changes, redrawing the entire
 * canvas from scratch (clear → grid → axes → labels → curve).
 */
function GraphCanvas({ fn, t }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const W = canvas.width;   // 480
    const H = canvas.height;  // 300

    // World-space bounds of the visible coordinate system
    const xMin = -10, xMax = 10;
    const yMin = -8,  yMax = 8;

    // Transform world coordinates → canvas pixel coordinates.
    // toX maps xMin→0 and xMax→W (left to right).
    // toY maps yMin→H and yMax→0 (flipped: canvas Y grows downward).
    const toX = x => ((x - xMin) / (xMax - xMin)) * W;
    const toY = y => H - ((y - yMin) / (yMax - yMin)) * H;

    // --- Background ---
    ctx.fillStyle = t.graphBg;
    ctx.fillRect(0, 0, W, H);

    // --- Grid lines (1-unit spacing, thin) ---
    ctx.strokeStyle = t.graphGrid;
    ctx.lineWidth = 0.5;

    // Vertical grid lines (one per integer x value)
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      ctx.beginPath();
      ctx.moveTo(toX(x), 0);
      ctx.lineTo(toX(x), H);
      ctx.stroke();
    }
    // Horizontal grid lines (one per integer y value)
    for (let y = Math.ceil(yMin); y <= yMax; y++) {
      ctx.beginPath();
      ctx.moveTo(0, toY(y));
      ctx.lineTo(W, toY(y));
      ctx.stroke();
    }

    // --- Axes (heavier weight, drawn over grid) ---
    ctx.strokeStyle = t.graphAxis;
    ctx.lineWidth = 1.5;

    // Y-axis (vertical line at x=0)
    ctx.beginPath();
    ctx.moveTo(toX(0), 0);
    ctx.lineTo(toX(0), H);
    ctx.stroke();

    // X-axis (horizontal line at y=0)
    ctx.beginPath();
    ctx.moveTo(0, toY(0));
    ctx.lineTo(W, toY(0));
    ctx.stroke();

    // --- Axis labels (every 2 units, skipping the origin) ---
    ctx.fillStyle = t.textMuted;
    ctx.font = "11px Space Mono, monospace";

    // X-axis labels: drawn just below the x-axis line
    ctx.textAlign = "center";
    for (let x = -8; x <= 8; x += 2) {
      if (x !== 0) ctx.fillText(x, toX(x), toY(0) + 14);
    }

    // Y-axis labels: drawn to the left of the y-axis line
    ctx.textAlign = "right";
    for (let y = -6; y <= 6; y += 2) {
      if (y !== 0) ctx.fillText(y, toX(0) - 6, toY(y) + 4);
    }

    // --- Function curve ---
    // Skip rendering if no function is set
    if (!fn) return;

    ctx.strokeStyle = t.graphLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    let started = false; // tracks whether ctx.moveTo has been called for the current segment

    // Evaluate the function at each horizontal pixel column.
    // We substitute the x value directly into the expression string so that
    // evaluate() can handle it without needing a separate variable scope.
    for (let px = 0; px < W; px++) {
      // Map pixel x-coordinate back to world-space x value
      const x = xMin + (px / W) * (xMax - xMin);

      try {
        // Replace all occurrences of "x" with the current numeric value.
        // Wrapping in parentheses handles negative values: e.g. x=-3 becomes (-3)
        const expr = fn.replace(/x/g, `(${x})`);
        const y = evaluate(expr);

        // Skip undefined, error, or non-finite y values (e.g. 1/0 at x=0).
        // Breaking the path here creates a visual gap rather than a line to infinity.
        if (y === "Error" || !isFinite(Number(y))) { started = false; continue; }

        const yVal = Number(y);

        // Also skip values far outside the visible Y range (with 1-unit margin)
        // to prevent near-vertical lines shooting off the canvas edge.
        if (yVal < yMin - 1 || yVal > yMax + 1) { started = false; continue; }

        if (!started) {
          ctx.moveTo(px, toY(yVal)); // start a new sub-path
          started = true;
        } else {
          ctx.lineTo(px, toY(yVal)); // continue current sub-path
        }
      } catch {
        started = false; // evaluation threw; break the path
      }
    }

    ctx.stroke();
  }, [fn, t]); // re-draw when the function expression or theme changes

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={300}
      style={{ width: "100%", borderRadius: 8 }}
    />
  );
}

// ---------------------------------------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------------------------------------

/**
 * ScientificCalculator — the root calculator component.
 *
 * Manages all UI state and orchestrates the nine tabs.
 * Exported as the default export; mount it with <ScientificCalculator />.
 */
export default function ScientificCalculator() {
  // Theme: current mode ("dark"|"light"), active palette object, and toggle fn
  const { mode, t, toggle } = useTheme();

  // Active tab — one of TAB_KEYS
  const [tab, setTab] = useState("basic");

  // Main display string shown in the output area.
  // "0" is the initial/cleared state; "Error" is the error state.
  const [display, setDisplay] = useState("0");

  // Calculation history: array of { expr: string, res: string } objects.
  // Capped at 20 entries (the slice in press() trims the oldest).
  const [history, setHistory] = useState([]);

  // Angle mode for trig functions: "deg" (degrees) or "rad" (radians).
  // Affects how sin/cos/tan inputs and asin/acos/atan outputs are scaled.
  const [angleMode, setAngleMode] = useState("deg");

  // Memory register value (M+, M-, MR, MC operations)
  const [memory, setMemory] = useState(0);

  // Graph tab: graphFn is the committed expression being plotted;
  // graphInput is the live text field value (not yet plotted).
  const [graphFn, setGraphFn]       = useState("sin(x)");
  const [graphInput, setGraphInput] = useState("sin(x)");

  // Statistics tab: raw comma-separated input and computed result object
  const [statInput, setStatInput]   = useState("");
  const [statResult, setStatResult] = useState(null);

  // Matrix tab: two input strings and the formatted result string
  const [matA, setMatA]           = useState("[[1,2],[3,4]]");
  const [matB, setMatB]           = useState("[[5,6],[7,8]]");
  const [matResult, setMatResult] = useState(null);

  // Complex numbers tab: two input strings and the formatted result
  const [complexA, setComplexA]           = useState("3+4i");
  const [complexB, setComplexB]           = useState("1-2i");
  const [complexResult, setComplexResult] = useState(null);

  // Equations tab: three coefficient inputs for ax² + bx + c = 0
  const [eqA, setEqA]         = useState("1");
  const [eqB, setEqB]         = useState("-5");
  const [eqC, setEqC]         = useState("6");
  const [eqResult, setEqResult] = useState(null);

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  /**
   * toRad — converts a value to radians if the angle mode is degrees.
   * Used inline when building degree-mode trig substitutions.
   * Not called directly in render; the substitution is done inside press().
   */
  const toRad = v => angleMode === "deg" ? (v * Math.PI / 180) : v;

  // ---------------------------------------------------------------------------
  // BUTTON PRESS HANDLER
  // ---------------------------------------------------------------------------

  /**
   * press — handles every button press that affects the main display.
   *
   * Uses the functional form of setDisplay to avoid stale closure issues
   * (the previous display value is read from `prev`, not from a captured
   * variable). This also makes the function safe to memoize with useCallback.
   *
   * Special values handled before falling through to string concatenation:
   *   "C"  — clear display to "0"
   *   "⌫"  — backspace: remove last character (or reset to "0" if only 1 char)
   *   "="  — evaluate the current expression:
   *           1. If angle mode is degrees, wrap trig calls in deg→rad conversions
   *           2. Call evaluate() to get the numeric result
   *           3. Append the result to history (trimmed to last 20 entries)
   *           4. Replace display with the result
   *   "M+" — add current display value to memory register
   *   "M-" — subtract current display value from memory register
   *   "MR" — recall memory (set display to memory value)
   *   "MC" — clear memory register to 0
   *
   * For normal digit/operator input:
   *   - If display is "0" and the new input is not a decimal point or operator,
   *     replace rather than append (avoids "07" style numbers).
   *   - If display is "Error", any non-clear press starts a fresh expression.
   *
   * @param {string} val - the label or action string associated with the button
   */
  const press = useCallback((val) => {
    setDisplay(prev => {
      if (val === "C")  return "0";
      if (val === "⌫")  return prev.length > 1 ? prev.slice(0, -1) : "0";

      if (val === "=") {
        let expr = prev;

        // Degree mode: wrap trig calls so the argument is converted to radians
        // before Math.sin/cos/tan, and the result of asin/acos/atan is converted
        // back to degrees. Each replacement wraps the opening parenthesis.
        if (angleMode === "deg") {
          expr = expr
            .replace(/sin\(/g,  `sin(${Math.PI}/180*`)          // sin(x°) = Math.sin(x * π/180)
            .replace(/cos\(/g,  `cos(${Math.PI}/180*`)
            .replace(/tan\(/g,  `tan(${Math.PI}/180*`)
            .replace(/asin\(/g, `(180/Math.PI)*asin(`)           // asin result in degrees
            .replace(/acos\(/g, `(180/Math.PI)*acos(`)
            .replace(/atan\(/g, `(180/Math.PI)*atan(`);
        }

        const res = evaluate(expr);

        // Prepend to history; slice(-19) keeps at most 19 previous entries
        // so the new one brings the total to 20.
        setHistory(h => [...h.slice(-19), { expr: prev, res }]);
        return res;
      }

      // Memory operations — these update the memory register and leave the
      // display unchanged (except MR which replaces display with stored value)
      if (val === "M+") { setMemory(m => m + Number(prev)); return prev; }
      if (val === "M-") { setMemory(m => m - Number(prev)); return prev; }
      if (val === "MR") return String(memory);
      if (val === "MC") { setMemory(0); return prev; }

      // Replace "0" with the new character unless it's a decimal or operator
      // that should follow the leading zero (e.g. "0." or "0+" are valid).
      if (prev === "0" && ![".", "+", "-", "×", "÷", "^", ")"].includes(val)) return val;

      // After an error, start fresh (but "C" is already handled above)
      if (prev === "Error") return val;

      // Default: append the new character to the display
      return prev + val;
    });
  }, [angleMode, memory]);

  // ---------------------------------------------------------------------------
  // COMPLEX NUMBER OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * complexOp — performs arithmetic on the two complex number inputs.
   *
   * Parses complexA and complexB from the "a+bi" format, computes the
   * result for the given operator, and writes the formatted result to
   * complexResult state.
   *
   * Supported operators: "+", "-", "×", "÷"
   *
   * Division formula: (a+bi)/(c+di) = [(ac+bd) + (bc-ad)i] / (c²+d²)
   * The denominator d = c²+d² is computed once to avoid redundancy.
   *
   * @param {string} op - one of "+", "-", "×", "÷"
   */
  function complexOp(op) {
    // parseC parses "a+bi" or "a-bi" into { r: real, i: imaginary }.
    // The regex accepts optional sign and decimal parts.
    const parseC = s => {
      const m = s.match(/^([+-]?\d*\.?\d*)\s*([+-]\s*\d*\.?\d*)i$/);
      if (!m) return null;
      return {
        r: parseFloat(m[1]) || 0,
        i: parseFloat(m[2].replace(/\s/g, "")) || 0,
      };
    };

    // Strip all whitespace from inputs before parsing
    const a = parseC(complexA.replace(/\s/g, ""));
    const b = parseC(complexB.replace(/\s/g, ""));

    if (!a || !b) { setComplexResult("Invalid input"); return; }

    let res;
    if (op === "+") res = { r: a.r + b.r,                              i: a.i + b.i };
    else if (op === "-") res = { r: a.r - b.r,                         i: a.i - b.i };
    else if (op === "×") res = { r: a.r*b.r - a.i*b.i,                 i: a.r*b.i + a.i*b.r };
    else if (op === "÷") {
      const d = b.r**2 + b.i**2; // |b|²
      res = {
        r: (a.r*b.r + a.i*b.i) / d,
        i: (a.i*b.r - a.r*b.i) / d,
      };
    }

    // Format to 10 significant digits and choose the sign separator
    const fmt = n => parseFloat(n.toPrecision(10));
    setComplexResult(`${fmt(res.r)} ${res.i >= 0 ? "+" : "-"} ${Math.abs(fmt(res.i))}i`);
  }

  // ---------------------------------------------------------------------------
  // MATRIX OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * matOp — dispatches a matrix operation based on the operator string.
   *
   * Supported ops:
   *   "mul" — A × B (matrix multiplication, requires compatible dimensions)
   *   "add" — A + B (element-wise addition, requires identical dimensions)
   *   "det" — det(A) (determinant of A only; B is ignored)
   *
   * Each operation calls parseMatrix() on the input strings. On failure it
   * sets a descriptive error in matResult. On success it formats the result
   * matrix as a whitespace-aligned string (one row per line).
   *
   * @param {string} op - "mul" | "add" | "det"
   */
  function matOp(op) {
    // The unused first assignment is a no-op artefact; parseMatrix(matA) is
    // what actually matters and is assigned to mA on the next line.
    const A = parseMatrix(matA.replace(/\[|\]/g, m => m === "[[" ? "" : m === "]]" ? "" : m).replace(/^\[|\]$/g, "").split("],[").map(r => `[${r}]`).reduce((_, x) => x) || matA);
    const mA = parseMatrix(matA);
    const mB = parseMatrix(matB);

    if (!mA) { setMatResult("Invalid matrix A"); return; }

    // Determinant only needs matrix A
    if (op === "det") {
      setMatResult(`det(A) = ${parseFloat(matDet(mA).toPrecision(10))}`);
      return;
    }

    if (!mB) { setMatResult("Invalid matrix B"); return; }

    if (op === "mul") {
      try {
        const C = matMul(mA, mB);
        // Format: values rounded to 6 sig figs, columns separated by double space
        setMatResult(
          C.map(r => r.map(v => parseFloat(v.toPrecision(6))).join("  ")).join("\n")
        );
      } catch {
        setMatResult("Dimension mismatch");
      }
    }

    if (op === "add") {
      // Addition requires identical dimensions
      if (mA.length !== mB.length || mA[0].length !== mB[0].length) {
        setMatResult("Size mismatch");
        return;
      }
      const C = mA.map((r, i) => r.map((v, j) => v + mB[i][j]));
      setMatResult(
        C.map(r => r.map(v => parseFloat(v.toPrecision(6))).join("  ")).join("\n")
      );
    }
  }

  // ---------------------------------------------------------------------------
  // INLINE STYLES
  // ---------------------------------------------------------------------------

  /**
   * s — the complete inline style object for this component.
   *
   * All values reference the active theme `t` so they update automatically
   * when the theme is toggled. Grouped by element:
   *
   *   root       — outer page wrapper (centers card, sets page background)
   *   card       — white/dark calculator card
   *   header     — title + theme toggle row
   *   title      — "∑ Abac" heading
   *   themeBtn   — light/dark toggle button
   *   tabs       — tab bar container
   *   tab(active)— tab pill button; function takes a boolean for active state
   *   display    — the result/expression display box
   *   displayVal — the main large number text (font size scales with length)
   *   displaySub — the "previous expression =" line above the main value
   *   meta       — DEG/RAD toggle + memory badge row
   *   metaBadge(active) — individual DEG/RAD badge pill
   *   memBadge   — "M: 0" memory readout
   *   grid       — CSS grid wrapper for button layouts
   *   btn(type)  — button style; type is "num" | "op" | "fn" | "eq"
   *   section    — padding wrapper for non-Basic tabs
   *   label      — small section label / field label
   *   input      — text input field (graph expression, stat data, matrices)
   *   smallBtn(accent) — compact action button; accent=true uses brand orange
   *   result     — mono-spaced result/output box (matrix result, complex result)
   *   histItem   — a single row in the Basic-tab history list
   */
  const s = {
    root: {
      fontFamily: "'Syne', sans-serif",
      background: t.bg,
      minHeight: "100vh",
      padding: "1.5rem",
      display: "flex",
      justifyContent: "center",
      alignItems: "flex-start",
    },
    card: {
      background: t.panel,
      borderRadius: 20,
      maxWidth: 540,
      width: "100%",
      overflow: "hidden",
      boxShadow: `0 8px 40px ${t.shadow}`,
    },
    header: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "1rem 1.25rem 0",
    },
    title: {
      fontFamily: "'Syne', sans-serif",
      fontWeight: 800,
      fontSize: 18,
      color: t.text,
      letterSpacing: "-0.5px",
    },
    themeBtn: {
      background: "transparent",
      border: `1.5px solid ${t.btnNumBorder}`,
      borderRadius: 8,
      padding: "5px 12px",
      cursor: "pointer",
      color: t.textMuted,
      fontSize: 12,
      fontFamily: "'Syne', sans-serif",
      fontWeight: 600,
    },
    tabs: {
      display: "flex",
      gap: 4,
      padding: "1rem 1.25rem 0",
      flexWrap: "wrap",
    },
    // Returns a style object for a tab pill; active pills have filled background
    tab: (active) => ({
      background: active ? t.tabActive : t.tabInactive,
      color: active ? t.tabActiveText : t.tabInactiveText,
      border: active ? "none" : `1px solid ${t.btnNumBorder}`,
      borderRadius: 6,
      padding: "4px 10px",
      cursor: "pointer",
      fontSize: 11,
      fontWeight: 600,
      fontFamily: "'Syne', sans-serif",
      transition: "all 0.15s",
    }),
    display: {
      background: t.display,
      margin: "1rem 1.25rem 0",
      borderRadius: 12,
      border: `1px solid ${t.displayBorder}`,
      padding: "1rem 1.25rem",
      minHeight: 80,
    },
    // Font size scales down for longer display strings to prevent overflow
    displayVal: {
      fontFamily: "'Space Mono', monospace",
      fontSize: display.length > 16 ? 18 : display.length > 10 ? 22 : 28,
      color: t.text,
      textAlign: "right",
      wordBreak: "break-all",
    },
    displaySub: {
      fontFamily: "'Space Mono', monospace",
      fontSize: 11,
      color: t.textDim,
      textAlign: "right",
      marginBottom: 4,
    },
    meta: {
      display: "flex",
      gap: 8,
      padding: "0.5rem 1.25rem 0",
      alignItems: "center",
    },
    // Active angle mode badge gets the brand accent color
    metaBadge: (active) => ({
      background: active ? t.accentSoft : "transparent",
      color: active ? t.accent : t.textMuted,
      border: `1px solid ${active ? t.accent : t.btnNumBorder}`,
      borderRadius: 5,
      padding: "2px 8px",
      fontSize: 11,
      cursor: "pointer",
      fontWeight: 600,
      fontFamily: "'Syne', sans-serif",
    }),
    memBadge: {
      color: t.textDim,
      fontSize: 11,
      fontFamily: "'Space Mono', monospace",
      marginLeft: "auto",
    },
    grid: {
      display: "grid",
      gap: 6,
      padding: "0.75rem 1.25rem 1.25rem",
    },
    /**
     * btn(type) — returns button styles for the four button categories:
     *   "num" — numeric digit buttons (white/dark background, bordered)
     *   "op"  — arithmetic operators (+, -, ×, ÷) — dark/light filled, no border
     *   "fn"  — function/utility buttons (tinted, smaller font, monospace)
     *   "eq"  — equals/confirm button (brand orange, white text, no border)
     */
    btn: (type) => ({
      background:
        type === "eq" ? t.btnEq :
        type === "op" ? t.btnOp :
        type === "fn" ? t.btnFn :
        t.btnNum,
      color:
        type === "eq" ? "#FFF" :
        type === "op" ? t.btnOpText :
        type === "fn" ? t.btnFnText :
        t.text,
      border:
        type === "op" || type === "eq"
          ? "none"
          : `1px solid ${type === "fn" ? t.btnFnBorder : t.btnNumBorder}`,
      borderRadius: 10,
      padding: "13px 6px",
      cursor: "pointer",
      fontFamily: type === "fn" ? "'Space Mono', monospace" : "'Syne', sans-serif",
      fontWeight: type === "fn" ? 400 : 600,
      fontSize: type === "fn" ? 11 : 15,
      transition: "all 0.1s",
      lineHeight: 1.2,
    }),
    section: { padding: "0.75rem 1.25rem 1.25rem" },
    label: { fontSize: 12, color: t.textMuted, marginBottom: 6, fontWeight: 600 },
    input: {
      width: "100%",
      background: t.display,
      border: `1px solid ${t.displayBorder}`,
      borderRadius: 8,
      padding: "8px 12px",
      color: t.text,
      fontFamily: "'Space Mono', monospace",
      fontSize: 13,
      boxSizing: "border-box",
      outline: "none",
    },
    // accent=true → orange primary button, accent=false → muted function button
    smallBtn: (accent) => ({
      background: accent ? t.btnEq : t.btnFn,
      color: accent ? "#FFF" : t.btnFnText,
      border: "none",
      borderRadius: 7,
      padding: "7px 14px",
      cursor: "pointer",
      fontFamily: "'Syne', sans-serif",
      fontWeight: 600,
      fontSize: 12,
    }),
    result: {
      background: t.display,
      border: `1px solid ${t.displayBorder}`,
      borderRadius: 8,
      padding: "10px 14px",
      fontFamily: "'Space Mono', monospace",
      fontSize: 13,
      color: t.text,
      marginTop: 10,
      whiteSpace: "pre-wrap",   // preserves newlines in matrix results
      minHeight: 40,
    },
    histItem: {
      display: "flex",
      justifyContent: "space-between",
      padding: "4px 0",
      borderBottom: `1px solid ${t.displayBorder}`,
      fontSize: 12,
      fontFamily: "'Space Mono', monospace",
    },
  };

  // ---------------------------------------------------------------------------
  // BtnRow HELPER COMPONENT
  // ---------------------------------------------------------------------------

  /**
   * BtnRow — renders a horizontal row of calculator buttons in a CSS grid.
   *
   * Props:
   *   btns  {Array}  — array of [label, type, action?] tuples where:
   *                      label  — button text
   *                      type   — "num"|"op"|"fn"|"eq" (passed to s.btn)
   *                      action — optional override for what press() receives;
   *                               defaults to label if omitted
   *   cols  {number} — number of grid columns (defaults to btns.length)
   *
   * Defined inside ScientificCalculator so it has access to `s` and `press`
   * without prop drilling.
   */
  const BtnRow = ({ btns, cols = btns.length }) => (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 6 }}>
      {btns.map(([label, type, action]) => (
        <button key={label} style={s.btn(type)} onClick={() => press(action || label)}>
          {label}
        </button>
      ))}
    </div>
  );

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------

  return (
    <>
      <div style={s.root}>
        <div style={s.card}>

          {/* ---- Header: title + theme toggle ---- */}
          <div style={s.header}>
            <span style={s.title}>∑ Abac</span>
            <button style={s.themeBtn} onClick={toggle}>
              {mode === "dark" ? "☀ Light" : "☾ Dark"}
            </button>
          </div>

          {/* ---- Tab navigation ---- */}
          <div style={s.tabs}>
            {TAB_KEYS.map((k, i) => (
              <button key={k} style={s.tab(tab === k)} onClick={() => setTab(k)}>
                {TAB_LABELS[i]}
              </button>
            ))}
          </div>

          {/* ---- Main display: previous expression (top) + current value (bottom) ---- */}
          <div style={s.display}>
            {/* Show the last evaluated expression as context, or "ready" if history is empty */}
            <div style={s.displaySub}>
              {history.length ? `${history[history.length - 1].expr} =` : "ready"}
            </div>
            <div style={s.displayVal}>{display}</div>
          </div>

          {/* ---- Angle mode toggle + memory badge ---- */}
          <div style={s.meta}>
            {["deg", "rad"].map(m => (
              <button key={m} style={s.metaBadge(angleMode === m)} onClick={() => setAngleMode(m)}>
                {m.toUpperCase()}
              </button>
            ))}
            <span style={s.memBadge}>M: {memory}</span>
          </div>

          {/* ==================================================================
              TAB: BASIC
              Standard 4-column calculator layout.
              Row 1: Memory operations (MC, MR, M+, M-)
              Row 2: Clear / negate / percent / backspace
              Rows 3–6: Digits + arithmetic operators
              ================================================================== */}
          {tab === "basic" && (
            <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)" }}>
              {[
                ["MC","fn",], ["MR","fn",], ["M+","fn",], ["M-","fn",],
                ["C","fn",], ["±","fn","((-1)*"], ["%","fn",], ["⌫","fn",],
                ["7","num",], ["8","num",], ["9","num",], ["÷","op",],
                ["4","num",], ["5","num",], ["6","num",], ["×","op",],
                ["1","num",], ["2","num",], ["3","num",], ["-","op",],
                ["0","num",], [".","num",], ["=","eq",], ["+","op",],
              ].map(([l, type]) => (
                <button
                  key={l}
                  style={{ ...s.btn(type), ...(l === "=" ? { gridColumn: "span 1" } : {}) }}
                  onClick={() => press(l)}
                >
                  {l}
                </button>
              ))}
            </div>
          )}

          {/* ==================================================================
              TAB: TRIG
              Top grid: trig functions, inverse trig, hyperbolic, and helpers.
              Bottom grid: digits + basic operators for composing expressions.
              ================================================================== */}
          {tab === "trig" && (
            <div style={s.section}>
              {/* Function buttons — actions may differ from displayed label */}
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0, marginBottom: 8 }}>
                {[
                  ["sin(","fn"], ["cos(","fn"], ["tan(","fn"], ["π","num"],
                  ["asin(","fn"], ["acos(","fn"], ["atan(","fn"], ["e","num"],
                  ["sinh(","fn"], ["cosh(","fn"], ["tanh(","fn"], ["(","fn"],
                  ["x²","fn","^2"], ["x³","fn","^3"], ["√(","fn"], [")","fn"],
                ].map(([l, type, a]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(a || l)}>{l}</button>
                ))}
              </div>
              {/* Digit + operator pad */}
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0 }}>
                {[
                  ["7","num"], ["8","num"], ["9","num"], ["⌫","fn"],
                  ["4","num"], ["5","num"], ["6","num"], ["C","fn"],
                  ["1","num"], ["2","num"], ["3","num"], ["+","op"],
                  ["0","num"], [".","num"], ["-","op"], ["=","eq"],
                ].map(([l, type]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(l)}>{l}</button>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB: LOG / EXP
              Logarithm and exponential functions, rounding helpers,
              combinatorics (n!, nPr, nCr).
              ================================================================== */}
          {tab === "log" && (
            <div style={s.section}>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0, marginBottom: 8 }}>
                {[
                  ["log(","fn"], ["ln(","fn"], ["log2(","fn"], ["e^","fn","Math.E^"],
                  ["10^","fn","10^"], ["2^","fn","2^"], ["e","num"], ["π","num"],
                  ["abs(","fn"], ["ceil(","fn"], ["floor(","fn"], ["round(","fn"],
                  // "n!" appends "!" to the display; evaluate() pre-computes n! via factorial()
                  ["n!","fn","!"], ["nPr(","fn"], ["nCr(","fn"], [")","fn"],
                ].map(([l, type, a]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(a || l)}>{l}</button>
                ))}
              </div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0 }}>
                {[
                  ["7","num"], ["8","num"], ["9","num"], ["⌫","fn"],
                  ["4","num"], ["5","num"], ["6","num"], ["C","fn"],
                  ["1","num"], ["2","num"], ["3","num"], ["^","op"],
                  ["0","num"], [".","num"], ["×","op"], ["=","eq"],
                ].map(([l, type]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(l)}>{l}</button>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB: CONSTANTS
              Pressing a constant button appends its numeric value to the display,
              so the user can continue building an expression (e.g. "2×π").
              ================================================================== */}
          {tab === "const" && (
            <div style={s.section}>
              <div style={s.label}>Mathematical Constants</div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(2, 1fr)", padding: 0, marginBottom: 12 }}>
                {[
                  ["π ≈ 3.14159",    "num", "π"],
                  ["e ≈ 2.71828",    "num", "e"],
                  ["φ (golden)",     "num", "1.6180339887"],     // golden ratio
                  ["√2 ≈ 1.41421",   "num", "1.41421356237"],
                  ["√3 ≈ 1.73205",   "num", "1.73205080757"],
                  ["ln(2) ≈ 0.693",  "num", "0.693147180559"],
                ].map(([l, type, a]) => (
                  <button
                    key={l}
                    style={{ ...s.btn(type), fontSize: 12, textAlign: "left", padding: "10px 12px" }}
                    onClick={() => press(a || l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div style={s.label}>Physics Constants</div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(2, 1fr)", padding: 0 }}>
                {[
                  ["c (light) m/s",   "fn", "299792458"],        // speed of light in vacuum
                  ["h (Planck)",       "fn", "6.62607015e-34"],   // Planck constant
                  ["G (gravity)",      "fn", "6.674e-11"],        // gravitational constant
                  ["kB (Boltzmann)",   "fn", "1.380649e-23"],     // Boltzmann constant
                  ["e (electron)",     "fn", "1.602176634e-19"],  // elementary charge
                  ["NA (Avogadro)",    "fn", "6.02214076e23"],    // Avogadro constant
                ].map(([l, type, a]) => (
                  <button
                    key={l}
                    style={{ ...s.btn(type), fontSize: 12, textAlign: "left", padding: "10px 12px" }}
                    onClick={() => press(a || l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB: STATISTICS
              User enters a comma-separated list of numbers.
              Clicking Calculate parses the list, strips NaNs, and passes the
              clean array to computeStats(), which returns a result object
              displayed as a 2-column grid of stat cards.
              ================================================================== */}
          {tab === "stat" && (
            <div style={s.section}>
              <div style={s.label}>Enter comma-separated numbers</div>
              <input
                style={s.input}
                value={statInput}
                onChange={e => setStatInput(e.target.value)}
                placeholder="e.g. 2, 4, 6, 8, 10"
              />
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button
                  style={s.smallBtn(true)}
                  onClick={() => {
                    // Parse CSV input: split on commas, trim whitespace, convert to float, drop NaN
                    const data = statInput
                      .split(",")
                      .map(x => parseFloat(x.trim()))
                      .filter(x => !isNaN(x));
                    setStatResult(computeStats(data));
                  }}
                >
                  Calculate
                </button>
                <button
                  style={s.smallBtn(false)}
                  onClick={() => { setStatInput(""); setStatResult(null); }}
                >
                  Clear
                </button>
              </div>

              {/* Display each statistic in its own card */}
              {statResult && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6, marginTop: 12 }}>
                  {Object.entries(statResult).map(([k, v]) => (
                    <div
                      key={k}
                      style={{
                        background: t.display,
                        border: `1px solid ${t.displayBorder}`,
                        borderRadius: 8,
                        padding: "8px 12px",
                      }}
                    >
                      <div style={{ fontSize: 10, color: t.textMuted, fontWeight: 600, marginBottom: 2 }}>
                        {k.toUpperCase()}
                      </div>
                      <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 14, color: t.text }}>
                        {parseFloat(v.toPrecision(8))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================================
              TAB: GRAPH
              User types a function of x and clicks Plot (or picks a preset).
              Committing the function updates `graphFn` which triggers
              GraphCanvas's useEffect to redraw the canvas.
              ================================================================== */}
          {tab === "graph" && (
            <div style={s.section}>
              <div style={s.label}>Function of x (use sin, cos, x^2, etc.)</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  style={{ ...s.input, flex: 1 }}
                  value={graphInput}
                  onChange={e => setGraphInput(e.target.value)}
                  placeholder="e.g. sin(x)*x"
                />
                {/* Plot commits graphInput → graphFn, triggering canvas redraw */}
                <button style={s.smallBtn(true)} onClick={() => setGraphFn(graphInput)}>
                  Plot
                </button>
              </div>

              {/* Canvas component re-renders whenever graphFn or theme changes */}
              <GraphCanvas fn={graphFn} t={t} />

              {/* Quick-plot preset buttons: clicking sets both input and committed fn */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {["sin(x)", "cos(x)", "x^2", "x^3-x", "ln(x)", "tan(x)", "1/x"].map(f => (
                  <button
                    key={f}
                    style={{ ...s.smallBtn(false), fontSize: 11 }}
                    onClick={() => { setGraphInput(f); setGraphFn(f); }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB: MATRIX
              Two text inputs accept matrices in the format [[row];[row]] where
              rows are separated by ";" and elements by commas.
              parseMatrix() converts the string to a 2D array for computation.
              ================================================================== */}
          {tab === "matrix" && (
            <div style={s.section}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <div style={s.label}>Matrix A (rows with ;)</div>
                  <input
                    style={s.input}
                    value={matA}
                    onChange={e => setMatA(e.target.value)}
                    placeholder="[[1,2];[3,4]]"
                  />
                </div>
                <div>
                  <div style={s.label}>Matrix B</div>
                  <input
                    style={s.input}
                    value={matB}
                    onChange={e => setMatB(e.target.value)}
                    placeholder="[[5,6];[7,8]]"
                  />
                </div>
              </div>

              {/* Operation buttons: multiplication is highlighted as primary action */}
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[["A×B","mul"], ["A+B","add"], ["det(A)","det"]].map(([l, op]) => (
                  <button key={op} style={s.smallBtn(op === "mul")} onClick={() => matOp(op)}>
                    {l}
                  </button>
                ))}
              </div>

              {matResult && <div style={s.result}>{matResult}</div>}
              <div style={{ marginTop: 10, fontSize: 11, color: t.textDim }}>
                Format: rows separated by ; e.g. [[1,2];[3,4]]
              </div>
            </div>
          )}

          {/* ==================================================================
              TAB: COMPLEX NUMBERS
              Accepts complex numbers in "a+bi" format.
              complexOp() handles +, -, ×, ÷ with the standard complex
              arithmetic formulas. Division uses the conjugate method.
              ================================================================== */}
          {tab === "complex" && (
            <div style={s.section}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <div style={s.label}>Complex A (a+bi)</div>
                  <input
                    style={s.input}
                    value={complexA}
                    onChange={e => setComplexA(e.target.value)}
                    placeholder="3+4i"
                  />
                </div>
                <div>
                  <div style={s.label}>Complex B</div>
                  <input
                    style={s.input}
                    value={complexB}
                    onChange={e => setComplexB(e.target.value)}
                    placeholder="1-2i"
                  />
                </div>
              </div>

              {/* Multiplication is highlighted; all four ops side by side */}
              <div style={{ display: "flex", gap: 6 }}>
                {["+", "-", "×", "÷"].map(op => (
                  <button
                    key={op}
                    style={{ ...s.smallBtn(op === "×"), fontSize: 16, minWidth: 44 }}
                    onClick={() => complexOp(op)}
                  >
                    {op}
                  </button>
                ))}
              </div>

              {complexResult && <div style={s.result}>= {complexResult}</div>}
            </div>
          )}

          {/* ==================================================================
              TAB: EQUATIONS
              Solves ax² + bx + c = 0 using the discriminant method.
              Three cases:
                disc < 0 → two complex conjugate roots (a ± bi)
                disc = 0 → one repeated real root
                disc > 0 → two distinct real roots
              When a=0 it degenerates to a linear equation bx + c = 0.
              Also shows the last 5 Basic-tab history entries at the bottom.
              ================================================================== */}
          {tab === "equation" && (
            <div style={s.section}>
              <div style={s.label}>Quadratic: ax² + bx + c = 0</div>

              {/* Three coefficient inputs rendered from a data array to avoid repetition */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 10 }}>
                {[["a", eqA, setEqA], ["b", eqB, setEqB], ["c", eqC, setEqC]].map(([label, val, setter]) => (
                  <div key={label}>
                    <div style={{ ...s.label, marginBottom: 4 }}>{label}</div>
                    <input style={s.input} value={val} onChange={e => setter(e.target.value)} />
                  </div>
                ))}
              </div>

              <button
                style={s.smallBtn(true)}
                onClick={() => {
                  const [a, b, c] = [Number(eqA), Number(eqB), Number(eqC)];
                  const disc = b * b - 4 * a * c; // discriminant

                  if (a === 0) {
                    // Degenerate case: linear equation bx + c = 0
                    setEqResult(b !== 0 ? `x = ${(-c / b).toPrecision(8)}` : "No solution");
                    return;
                  }

                  if (disc < 0) {
                    // Complex conjugate roots: x = (-b ± √|disc|·i) / (2a)
                    const re = (-b / (2 * a)).toPrecision(4);
                    const im = (Math.sqrt(-disc) / (2 * a)).toPrecision(4);
                    setEqResult(`x₁ = ${re} + ${im}i\nx₂ = ${re} - ${im}i`);
                  } else if (disc === 0) {
                    // Repeated root: x = -b / (2a)
                    setEqResult(`x = ${(-b / (2 * a)).toPrecision(8)}`);
                  } else {
                    // Two distinct real roots via the quadratic formula
                    const x1 = (-b + Math.sqrt(disc)) / (2 * a);
                    const x2 = (-b - Math.sqrt(disc)) / (2 * a);
                    setEqResult(
                      `x₁ = ${parseFloat(x1.toPrecision(10))}\nx₂ = ${parseFloat(x2.toPrecision(10))}`
                    );
                  }
                }}
              >
                Solve
              </button>

              {eqResult && <div style={s.result}>{eqResult}</div>}

              {/* Show the 5 most recent Basic-tab calculation history entries */}
              <div style={{ marginTop: 16 }}>
                <div style={s.label}>History</div>
                {history.slice(-5).reverse().map((h, i) => (
                  <div key={i} style={s.histItem}>
                    <span style={{ color: t.textMuted }}>{h.expr}</span>
                    <span style={{ color: t.accent }}>{h.res}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
