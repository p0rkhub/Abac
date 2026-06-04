import { useState, useRef, useEffect, useCallback } from "react";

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

function useTheme() {
  const [mode, setMode] = useState("dark");
  return { mode, t: THEMES[mode], toggle: () => setMode(m => m === "dark" ? "light" : "dark") };
}

const TAB_KEYS = ["basic","trig","log","const","stat","graph","matrix","complex","equation"];
const TAB_LABELS = ["Basic","Trig","Log/Exp","Constants","Statistics","Graph","Matrix","Complex","Equations"];

function evaluate(expr) {
  try {
    const cleaned = expr
      .replace(/π/g, "Math.PI")
      .replace(/e(?!\d)/g, "Math.E")
      .replace(/√\(([^)]+)\)/g, "Math.sqrt($1)")
      .replace(/∛\(([^)]+)\)/g, "Math.cbrt($1)")
      .replace(/\^/g, "**")
      .replace(/÷/g, "/")
      .replace(/×/g, "*")
      .replace(/sin\(/g, "Math.sin(")
      .replace(/cos\(/g, "Math.cos(")
      .replace(/tan\(/g, "Math.tan(")
      .replace(/asin\(/g, "Math.asin(")
      .replace(/acos\(/g, "Math.acos(")
      .replace(/atan\(/g, "Math.atan(")
      .replace(/sinh\(/g, "Math.sinh(")
      .replace(/cosh\(/g, "Math.cosh(")
      .replace(/tanh\(/g, "Math.tanh(")
      .replace(/log\(/g, "Math.log10(")
      .replace(/ln\(/g, "Math.log(")
      .replace(/log2\(/g, "Math.log2(")
      .replace(/abs\(/g, "Math.abs(")
      .replace(/ceil\(/g, "Math.ceil(")
      .replace(/floor\(/g, "Math.floor(")
      .replace(/round\(/g, "Math.round(")
      .replace(/(\d+)!/g, (_, n) => factorial(parseInt(n)))
      .replace(/nPr\((\d+),(\d+)\)/g, (_, n, r) => permutation(parseInt(n), parseInt(r)))
      .replace(/nCr\((\d+),(\d+)\)/g, (_, n, r) => combination(parseInt(n), parseInt(r)));
    // eslint-disable-next-line no-new-func
    const result = Function('"use strict"; return (' + cleaned + ')')();
    if (!isFinite(result)) return "Error";
    const rounded = parseFloat(result.toPrecision(12));
    return String(rounded);
  } catch {
    return "Error";
  }
}

function factorial(n) {
  if (n < 0 || n > 170) return "Error";
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function permutation(n, r) {
  if (r > n) return 0;
  let r2 = 1;
  for (let i = n; i > n - r; i--) r2 *= i;
  return r2;
}

function combination(n, r) {
  return permutation(n, r) / factorial(r);
}

function computeStats(data) {
  if (!data.length) return null;
  const n = data.length;
  const mean = data.reduce((a, b) => a + b, 0) / n;
  const sorted = [...data].sort((a, b) => a - b);
  const median = n % 2 === 0 ? (sorted[n/2-1] + sorted[n/2]) / 2 : sorted[Math.floor(n/2)];
  const variance = data.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  const stddev = Math.sqrt(variance);
  const min = sorted[0], max = sorted[n-1];
  const sum = data.reduce((a, b) => a + b, 0);
  return { n, mean, median, variance, stddev, min, max, sum };
}

function matMul(A, B) {
  const rows = A.length, cols = B[0].length, inner = B.length;
  return Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) =>
      Array.from({ length: inner }, (_, k) => A[i][k] * B[k][j]).reduce((a, b) => a + b, 0)
    )
  );
}

function matDet(M) {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0]*M[1][1] - M[0][1]*M[1][0];
  let d = 0;
  for (let j = 0; j < n; j++) {
    const sub = M.slice(1).map(row => row.filter((_, c) => c !== j));
    d += ((j % 2 === 0) ? 1 : -1) * M[0][j] * matDet(sub);
  }
  return d;
}

function parseMatrix(str) {
  try {
    const rows = str.trim().replace(/^\[|\]$/g, "").split(";").map(row =>
      row.trim().split(/[\s,]+/).map(Number)
    );
    if (rows.some(r => r.some(isNaN))) return null;
    return rows;
  } catch { return null; }
}

function solveLinear(a, b, c) {
  if (a === 0) return b !== 0 ? [-c/b] : [];
  return [(-b + Math.sqrt(b*b - 4*a*c)) / (2*a), (-b - Math.sqrt(b*b - 4*a*c)) / (2*a)];
}

function GraphCanvas({ fn, t }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const xMin = -10, xMax = 10, yMin = -8, yMax = 8;
    const toX = x => ((x - xMin) / (xMax - xMin)) * W;
    const toY = y => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.fillStyle = t.graphBg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = t.graphGrid;
    ctx.lineWidth = 0.5;
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      ctx.beginPath();
      ctx.moveTo(toX(x), 0);
      ctx.lineTo(toX(x), H);
      ctx.stroke();
    }
    for (let y = Math.ceil(yMin); y <= yMax; y++) {
      ctx.beginPath();
      ctx.moveTo(0, toY(y));
      ctx.lineTo(W, toY(y));
      ctx.stroke();
    }

    ctx.strokeStyle = t.graphAxis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(toX(0), 0);
    ctx.lineTo(toX(0), H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, toY(0));
    ctx.lineTo(W, toY(0));
    ctx.stroke();

    ctx.fillStyle = t.textMuted;
    ctx.font = "11px Space Mono, monospace";
    ctx.textAlign = "center";
    for (let x = -8; x <= 8; x += 2) {
      if (x !== 0) ctx.fillText(x, toX(x), toY(0) + 14);
    }
    ctx.textAlign = "right";
    for (let y = -6; y <= 6; y += 2) {
      if (y !== 0) ctx.fillText(y, toX(0) - 6, toY(y) + 4);
    }

    if (!fn) return;
    ctx.strokeStyle = t.graphLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px < W; px++) {
      const x = xMin + (px / W) * (xMax - xMin);
      try {
        const expr = fn.replace(/x/g, `(${x})`);
        const y = evaluate(expr);
        if (y === "Error" || !isFinite(Number(y))) { started = false; continue; }
        const yVal = Number(y);
        if (yVal < yMin - 1 || yVal > yMax + 1) { started = false; continue; }
        if (!started) { ctx.moveTo(px, toY(yVal)); started = true; }
        else ctx.lineTo(px, toY(yVal));
      } catch { started = false; }
    }
    ctx.stroke();
  }, [fn, t]);

  return <canvas ref={canvasRef} width={480} height={300} style={{ width: "100%", borderRadius: 8 }} />;
}

export default function ScientificCalculator() {
  const { mode, t, toggle } = useTheme();
  const [tab, setTab] = useState("basic");
  const [display, setDisplay] = useState("0");
  const [history, setHistory] = useState([]);
  const [angleMode, setAngleMode] = useState("deg");
  const [memory, setMemory] = useState(0);
  const [graphFn, setGraphFn] = useState("sin(x)");
  const [graphInput, setGraphInput] = useState("sin(x)");
  const [statInput, setStatInput] = useState("");
  const [statResult, setStatResult] = useState(null);
  const [matA, setMatA] = useState("[[1,2],[3,4]]");
  const [matB, setMatB] = useState("[[5,6],[7,8]]");
  const [matResult, setMatResult] = useState(null);
  const [complexA, setComplexA] = useState("3+4i");
  const [complexB, setComplexB] = useState("1-2i");
  const [complexResult, setComplexResult] = useState(null);
  const [eqA, setEqA] = useState("1");
  const [eqB, setEqB] = useState("-5");
  const [eqC, setEqC] = useState("6");
  const [eqResult, setEqResult] = useState(null);

  const toRad = v => angleMode === "deg" ? (v * Math.PI / 180) : v;

  const press = useCallback((val) => {
    setDisplay(prev => {
      if (val === "C") return "0";
      if (val === "⌫") return prev.length > 1 ? prev.slice(0, -1) : "0";
      if (val === "=") {
        let expr = prev;
        if (angleMode === "deg") {
          expr = expr
            .replace(/sin\(/g, `sin(${Math.PI}/180*`)
            .replace(/cos\(/g, `cos(${Math.PI}/180*`)
            .replace(/tan\(/g, `tan(${Math.PI}/180*`)
            .replace(/asin\(/g, `(180/Math.PI)*asin(`)
            .replace(/acos\(/g, `(180/Math.PI)*acos(`)
            .replace(/atan\(/g, `(180/Math.PI)*atan(`);
        }
        const res = evaluate(expr);
        setHistory(h => [...h.slice(-19), { expr: prev, res }]);
        return res;
      }
      if (val === "M+") { setMemory(m => m + Number(prev)); return prev; }
      if (val === "M-") { setMemory(m => m - Number(prev)); return prev; }
      if (val === "MR") return String(memory);
      if (val === "MC") { setMemory(0); return prev; }
      if (prev === "0" && ![".", "+", "-", "×", "÷", "^", ")"].includes(val)) return val;
      if (prev === "Error") return val === "C" ? "0" : val;
      return prev + val;
    });
  }, [angleMode, memory]);

  function complexOp(op) {
    const parseC = s => {
      const m = s.match(/^([+-]?\d*\.?\d*)\s*([+-]\s*\d*\.?\d*)i$/);
      if (!m) return null;
      return { r: parseFloat(m[1]) || 0, i: parseFloat(m[2].replace(/\s/g, "")) || 0 };
    };
    const a = parseC(complexA.replace(/\s/g, ""));
    const b = parseC(complexB.replace(/\s/g, ""));
    if (!a || !b) { setComplexResult("Invalid input"); return; }
    let res;
    if (op === "+") res = { r: a.r + b.r, i: a.i + b.i };
    else if (op === "-") res = { r: a.r - b.r, i: a.i - b.i };
    else if (op === "×") res = { r: a.r*b.r - a.i*b.i, i: a.r*b.i + a.i*b.r };
    else if (op === "÷") {
      const d = b.r**2 + b.i**2;
      res = { r: (a.r*b.r + a.i*b.i)/d, i: (a.i*b.r - a.r*b.i)/d };
    }
    const fmt = n => parseFloat(n.toPrecision(10));
    setComplexResult(`${fmt(res.r)} ${res.i >= 0 ? "+" : "-"} ${Math.abs(fmt(res.i))}i`);
  }

  function matOp(op) {
    const A = parseMatrix(matA.replace(/\[|\]/g, m => m === "[[" ? "" : m === "]]" ? "" : m).replace(/^\[|\]$/g, "").split("],[").map(r => `[${r}]`).reduce((_, x) => x) || matA);
    const mA = parseMatrix(matA), mB = parseMatrix(matB);
    if (!mA) { setMatResult("Invalid matrix A"); return; }
    if (op === "det") { setMatResult(`det(A) = ${parseFloat(matDet(mA).toPrecision(10))}`); return; }
    if (!mB) { setMatResult("Invalid matrix B"); return; }
    if (op === "mul") {
      try {
        const C = matMul(mA, mB);
        setMatResult(C.map(r => r.map(v => parseFloat(v.toPrecision(6))).join("  ")).join("\n"));
      } catch { setMatResult("Dimension mismatch"); }
    }
    if (op === "add") {
      if (mA.length !== mB.length || mA[0].length !== mB[0].length) { setMatResult("Size mismatch"); return; }
      const C = mA.map((r, i) => r.map((v, j) => v + mB[i][j]));
      setMatResult(C.map(r => r.map(v => parseFloat(v.toPrecision(6))).join("  ")).join("\n"));
    }
  }

  const s = {
    root: { fontFamily: "'Syne', sans-serif", background: t.bg, minHeight: "100vh", padding: "1.5rem", display: "flex", justifyContent: "center", alignItems: "flex-start" },
    card: { background: t.panel, borderRadius: 20, maxWidth: 540, width: "100%", overflow: "hidden", boxShadow: `0 8px 40px ${t.shadow}` },
    header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem 0" },
    title: { fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 18, color: t.text, letterSpacing: "-0.5px", },
    themeBtn: { background: "transparent", border: `1.5px solid ${t.btnNumBorder}`, borderRadius: 8, padding: "5px 12px", cursor: "pointer", color: t.textMuted, fontSize: 12, fontFamily: "'Syne', sans-serif", fontWeight: 600 },
    tabs: { display: "flex", gap: 4, padding: "1rem 1.25rem 0", flexWrap: "wrap" },
    tab: (active) => ({ background: active ? t.tabActive : t.tabInactive, color: active ? t.tabActiveText : t.tabInactiveText, border: active ? "none" : `1px solid ${t.btnNumBorder}`, borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: "'Syne', sans-serif", transition: "all 0.15s" }),
    display: { background: t.display, margin: "1rem 1.25rem 0", borderRadius: 12, border: `1px solid ${t.displayBorder}`, padding: "1rem 1.25rem", minHeight: 80 },
    displayVal: { fontFamily: "'Space Mono', monospace", fontSize: display.length > 16 ? 18 : display.length > 10 ? 22 : 28, color: t.text, textAlign: "right", wordBreak: "break-all" },
    displaySub: { fontFamily: "'Space Mono', monospace", fontSize: 11, color: t.textDim, textAlign: "right", marginBottom: 4 },
    meta: { display: "flex", gap: 8, padding: "0.5rem 1.25rem 0", alignItems: "center" },
    metaBadge: (active) => ({ background: active ? t.accentSoft : "transparent", color: active ? t.accent : t.textMuted, border: `1px solid ${active ? t.accent : t.btnNumBorder}`, borderRadius: 5, padding: "2px 8px", fontSize: 11, cursor: "pointer", fontWeight: 600, fontFamily: "'Syne', sans-serif" }),
    memBadge: { color: t.textDim, fontSize: 11, fontFamily: "'Space Mono', monospace", marginLeft: "auto" },
    grid: { display: "grid", gap: 6, padding: "0.75rem 1.25rem 1.25rem" },
    btn: (type) => ({
      background: type === "eq" ? t.btnEq : type === "op" ? t.btnOp : type === "fn" ? t.btnFn : t.btnNum,
      color: type === "eq" ? "#FFF" : type === "op" ? t.btnOpText : type === "fn" ? t.btnFnText : t.text,
      border: type === "op" || type === "eq" ? "none" : `1px solid ${type === "fn" ? t.btnFnBorder : t.btnNumBorder}`,
      borderRadius: 10, padding: "13px 6px", cursor: "pointer", fontFamily: type === "fn" ? "'Space Mono', monospace" : "'Syne', sans-serif",
      fontWeight: type === "fn" ? 400 : 600, fontSize: type === "fn" ? 11 : 15, transition: "all 0.1s", lineHeight: 1.2,
    }),
    section: { padding: "0.75rem 1.25rem 1.25rem" },
    label: { fontSize: 12, color: t.textMuted, marginBottom: 6, fontWeight: 600 },
    input: { width: "100%", background: t.display, border: `1px solid ${t.displayBorder}`, borderRadius: 8, padding: "8px 12px", color: t.text, fontFamily: "'Space Mono', monospace", fontSize: 13, boxSizing: "border-box", outline: "none" },
    smallBtn: (accent) => ({ background: accent ? t.btnEq : t.btnFn, color: accent ? "#FFF" : t.btnFnText, border: "none", borderRadius: 7, padding: "7px 14px", cursor: "pointer", fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 12 }),
    result: { background: t.display, border: `1px solid ${t.displayBorder}`, borderRadius: 8, padding: "10px 14px", fontFamily: "'Space Mono', monospace", fontSize: 13, color: t.text, marginTop: 10, whiteSpace: "pre-wrap", minHeight: 40 },
    histItem: { display: "flex", justifyContent: "space-between", padding: "4px 0", borderBottom: `1px solid ${t.displayBorder}`, fontSize: 12, fontFamily: "'Space Mono', monospace" },
  };

  const BtnRow = ({ btns, cols = btns.length }) => (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 6 }}>
      {btns.map(([label, type, action]) => (
        <button key={label} style={s.btn(type)} onClick={() => press(action || label)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div style={s.root}>
        <div style={s.card}>
          <div style={s.header}>
            <span style={s.title}>∑ Abac</span>
            <button style={s.themeBtn} onClick={toggle}>{mode === "dark" ? "☀ Light" : "☾ Dark"}</button>
          </div>

          <div style={s.tabs}>
            {TAB_KEYS.map((k, i) => (
              <button key={k} style={s.tab(tab === k)} onClick={() => setTab(k)}>{TAB_LABELS[i]}</button>
            ))}
          </div>

          <div style={s.display}>
            <div style={s.displaySub}>{history.length ? `${history[history.length-1].expr} =` : "ready"}</div>
            <div style={s.displayVal}>{display}</div>
          </div>

          <div style={s.meta}>
            {["deg","rad"].map(m => (
              <button key={m} style={s.metaBadge(angleMode === m)} onClick={() => setAngleMode(m)}>{m.toUpperCase()}</button>
            ))}
            <span style={s.memBadge}>M: {memory}</span>
          </div>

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
                <button key={l} style={{ ...s.btn(type), ...(l === "=" ? { gridColumn: "span 1" } : {}) }} onClick={() => press(l)}>
                  {l}
                </button>
              ))}
            </div>
          )}

          {tab === "trig" && (
            <div style={s.section}>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0, marginBottom: 8 }}>
                {[
                  ["sin(","fn"], ["cos(","fn"], ["tan(","fn"], ["π","num"],
                  ["asin(","fn"], ["acos(","fn"], ["atan(","fn"], ["e","num"],
                  ["sinh(","fn"], ["cosh(","fn"], ["tanh(","fn"], ["(","fn"],
                  ["x²","fn","^2"], ["x³","fn","^3"], ["√(","fn"], [")","fn"],
                ].map(([l,type,a]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(a||l)}>{l}</button>
                ))}
              </div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0 }}>
                {[
                  ["7","num"], ["8","num"], ["9","num"], ["⌫","fn"],
                  ["4","num"], ["5","num"], ["6","num"], ["C","fn"],
                  ["1","num"], ["2","num"], ["3","num"], ["+","op"],
                  ["0","num"], [".","num"], ["-","op"], ["=","eq"],
                ].map(([l,type]) => <button key={l} style={s.btn(type)} onClick={() => press(l)}>{l}</button>)}
              </div>
            </div>
          )}

          {tab === "log" && (
            <div style={s.section}>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0, marginBottom: 8 }}>
                {[
                  ["log(","fn"], ["ln(","fn"], ["log2(","fn"], ["e^","fn","Math.E^"],
                  ["10^","fn","10^"], ["2^","fn","2^"], ["e","num"], ["π","num"],
                  ["abs(","fn"], ["ceil(","fn"], ["floor(","fn"], ["round(","fn"],
                  ["n!","fn","!"], ["nPr(","fn"], ["nCr(","fn"], [")","fn"],
                ].map(([l,type,a]) => (
                  <button key={l} style={s.btn(type)} onClick={() => press(a||l)}>{l}</button>
                ))}
              </div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(4, 1fr)", padding: 0 }}>
                {[
                  ["7","num"], ["8","num"], ["9","num"], ["⌫","fn"],
                  ["4","num"], ["5","num"], ["6","num"], ["C","fn"],
                  ["1","num"], ["2","num"], ["3","num"], ["^","op"],
                  ["0","num"], [".","num"], ["×","op"], ["=","eq"],
                ].map(([l,type]) => <button key={l} style={s.btn(type)} onClick={() => press(l)}>{l}</button>)}
              </div>
            </div>
          )}

          {tab === "const" && (
            <div style={s.section}>
              <div style={{ ...s.label }}>Mathematical Constants</div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(2, 1fr)", padding: 0, marginBottom: 12 }}>
                {[
                  ["π ≈ 3.14159", "num", "π"],
                  ["e ≈ 2.71828", "num", "e"],
                  ["φ (golden)", "num", "1.6180339887"],
                  ["√2 ≈ 1.41421", "num", "1.41421356237"],
                  ["√3 ≈ 1.73205", "num", "1.73205080757"],
                  ["ln(2) ≈ 0.693", "num", "0.693147180559"],
                ].map(([l,type,a]) => (
                  <button key={l} style={{ ...s.btn(type), fontSize: 12, textAlign: "left", padding: "10px 12px" }} onClick={() => press(a||l)}>{l}</button>
                ))}
              </div>
              <div style={{ ...s.label }}>Physics Constants</div>
              <div style={{ ...s.grid, gridTemplateColumns: "repeat(2, 1fr)", padding: 0 }}>
                {[
                  ["c (light) m/s", "fn", "299792458"],
                  ["h (Planck)", "fn", "6.62607015e-34"],
                  ["G (gravity)", "fn", "6.674e-11"],
                  ["kB (Boltzmann)", "fn", "1.380649e-23"],
                  ["e (electron)", "fn", "1.602176634e-19"],
                  ["NA (Avogadro)", "fn", "6.02214076e23"],
                ].map(([l,type,a]) => (
                  <button key={l} style={{ ...s.btn(type), fontSize: 12, textAlign: "left", padding: "10px 12px" }} onClick={() => press(a||l)}>{l}</button>
                ))}
              </div>
            </div>
          )}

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
                <button style={s.smallBtn(true)} onClick={() => {
                  const data = statInput.split(",").map(x => parseFloat(x.trim())).filter(x => !isNaN(x));
                  setStatResult(computeStats(data));
                }}>Calculate</button>
                <button style={s.smallBtn(false)} onClick={() => { setStatInput(""); setStatResult(null); }}>Clear</button>
              </div>
              {statResult && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6, marginTop: 12 }}>
                  {Object.entries(statResult).map(([k, v]) => (
                    <div key={k} style={{ background: t.display, border: `1px solid ${t.displayBorder}`, borderRadius: 8, padding: "8px 12px" }}>
                      <div style={{ fontSize: 10, color: t.textMuted, fontWeight: 600, marginBottom: 2 }}>{k.toUpperCase()}</div>
                      <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 14, color: t.text }}>{parseFloat(v.toPrecision(8))}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "graph" && (
            <div style={s.section}>
              <div style={s.label}>Function of x (use sin, cos, x^2, etc.)</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input style={{ ...s.input, flex: 1 }} value={graphInput} onChange={e => setGraphInput(e.target.value)} placeholder="e.g. sin(x)*x" />
                <button style={s.smallBtn(true)} onClick={() => setGraphFn(graphInput)}>Plot</button>
              </div>
              <GraphCanvas fn={graphFn} t={t} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {["sin(x)", "cos(x)", "x^2", "x^3-x", "ln(x)", "tan(x)", "1/x"].map(f => (
                  <button key={f} style={{ ...s.smallBtn(false), fontSize: 11 }} onClick={() => { setGraphInput(f); setGraphFn(f); }}>{f}</button>
                ))}
              </div>
            </div>
          )}

          {tab === "matrix" && (
            <div style={s.section}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <div style={s.label}>Matrix A (rows with ;)</div>
                  <input style={s.input} value={matA} onChange={e => setMatA(e.target.value)} placeholder="[[1,2];[3,4]]" />
                </div>
                <div>
                  <div style={s.label}>Matrix B</div>
                  <input style={s.input} value={matB} onChange={e => setMatB(e.target.value)} placeholder="[[5,6];[7,8]]" />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[["A×B","mul"], ["A+B","add"], ["det(A)","det"]].map(([l, op]) => (
                  <button key={op} style={s.smallBtn(op === "mul")} onClick={() => matOp(op)}>{l}</button>
                ))}
              </div>
              {matResult && <div style={s.result}>{matResult}</div>}
              <div style={{ marginTop: 10, fontSize: 11, color: t.textDim }}>Format: rows separated by ; e.g. [[1,2];[3,4]]</div>
            </div>
          )}

          {tab === "complex" && (
            <div style={s.section}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div>
                  <div style={s.label}>Complex A (a+bi)</div>
                  <input style={s.input} value={complexA} onChange={e => setComplexA(e.target.value)} placeholder="3+4i" />
                </div>
                <div>
                  <div style={s.label}>Complex B</div>
                  <input style={s.input} value={complexB} onChange={e => setComplexB(e.target.value)} placeholder="1-2i" />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {["+","-","×","÷"].map(op => (
                  <button key={op} style={{ ...s.smallBtn(op === "×"), fontSize: 16, minWidth: 44 }} onClick={() => complexOp(op)}>{op}</button>
                ))}
              </div>
              {complexResult && <div style={s.result}>= {complexResult}</div>}
            </div>
          )}

          {tab === "equation" && (
            <div style={s.section}>
              <div style={s.label}>Quadratic: ax² + bx + c = 0</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 10 }}>
                {[["a", eqA, setEqA], ["b", eqB, setEqB], ["c", eqC, setEqC]].map(([label, val, setter]) => (
                  <div key={label}>
                    <div style={{ ...s.label, marginBottom: 4 }}>{label}</div>
                    <input style={s.input} value={val} onChange={e => setter(e.target.value)} />
                  </div>
                ))}
              </div>
              <button style={s.smallBtn(true)} onClick={() => {
                const [a, b, c] = [Number(eqA), Number(eqB), Number(eqC)];
                const disc = b*b - 4*a*c;
                if (a === 0) {
                  setEqResult(b !== 0 ? `x = ${(-c/b).toPrecision(8)}` : "No solution");
                  return;
                }
                if (disc < 0) {
                  const re = (-b / (2*a)).toPrecision(4);
                  const im = (Math.sqrt(-disc) / (2*a)).toPrecision(4);
                  setEqResult(`x₁ = ${re} + ${im}i\nx₂ = ${re} - ${im}i`);
                } else if (disc === 0) {
                  setEqResult(`x = ${(-b/(2*a)).toPrecision(8)}`);
                } else {
                  const x1 = (-b + Math.sqrt(disc)) / (2*a);
                  const x2 = (-b - Math.sqrt(disc)) / (2*a);
                  setEqResult(`x₁ = ${parseFloat(x1.toPrecision(10))}\nx₂ = ${parseFloat(x2.toPrecision(10))}`);
                }
              }}>Solve</button>
              {eqResult && <div style={s.result}>{eqResult}</div>}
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
