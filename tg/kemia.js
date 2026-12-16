/* Kémiai segédmotor: képlet-kiírás, atomszámlálás, rendezettség-ellenőrzés, kis egész együtthatók keresése.
   Belül ASCII képleteket használunk: "Ca3(PO4)2", "SO4^2-", "Fe^3+", "e-". */
"use strict";
const CH = (() => {
  const SUB = "₀₁₂₃₄₅₆₇₈₉", SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  function F(s) {                                  // ASCII → szép alak
    const k = s.indexOf("^"), body = k < 0 ? s : s.slice(0, k), ch = k < 0 ? "" : s.slice(k + 1);
    let out = "", sub = false;
    for (let i = 0; i < body.length; i++) {
      const c = body[i], p = i ? body[i - 1] : "";
      if (/\d/.test(c) && (/[A-Za-z)\]]/.test(p) || (/\d/.test(p) && sub))) { out += SUB[+c]; sub = true; }
      else { out += c; sub = false; }
    }
    if (ch) {
      const m = ch.match(/^(\d*)([+-])$/);
      out += (m[1] === "1" ? "" : m[1].replace(/\d/g, d => SUP[+d])) + (m[2] === "+" ? "⁺" : "⁻");
    }
    return out;
  }
  function atoms(f) {
    f = f.split("^")[0]; let i = 0;
    const num = () => { let s = ""; while (i < f.length && /\d/.test(f[i])) s += f[i++]; return s ? +s : 1; };
    function grp() {
      const m = {};
      while (i < f.length) {
        const c = f[i];
        if (c === "(") { i++; const g = grp(); i++; const n = num(); for (const k in g) m[k] = (m[k] || 0) + g[k] * n; }
        else if (c === ")") return m;
        else if (/[A-Z]/.test(c)) { let s = c; i++; while (i < f.length && /[a-z]/.test(f[i])) s += f[i++]; const n = num(); m[s] = (m[s] || 0) + n; }
        else i++;
      }
      return m;
    }
    return grp();
  }
  function charge(f) {
    const k = f.indexOf("^"); if (k < 0) return 0;
    const m = f.slice(k + 1).match(/^(\d*)([+-])$/); return (m[1] ? +m[1] : 1) * (m[2] === "+" ? 1 : -1);
  }
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  /* tally: az egyenlet két oldalán az atomok és töltések */
  function tally(left, right, cL, cR) {
    const L = {}, R = {}; let qL = 0, qR = 0;
    left.forEach((f, j) => { const a = atoms(f); for (const k in a) L[k] = (L[k] || 0) + a[k] * cL[j]; qL += charge(f) * cL[j]; });
    right.forEach((f, j) => { const a = atoms(f); for (const k in a) R[k] = (R[k] || 0) + a[k] * cR[j]; qR += charge(f) * cR[j]; });
    return { L, R, qL, qR };
  }
  function isBalanced(left, right, cL, cR) {
    if ([...cL, ...cR].some(x => !(x >= 1) || x % 1)) return false;
    const t = tally(left, right, cL, cR);
    const keys = new Set([...Object.keys(t.L), ...Object.keys(t.R)]);
    for (const k of keys) if ((t.L[k] || 0) !== (t.R[k] || 0)) return false;
    return t.qL === t.qR;
  }
  const isMinimal = c => c.reduce((g, x) => gcd(g, x), 0) === 1;
  /* legkisebb egész együtthatók kimerítő kereséssel (kis rendszerekhez) */
  function balance(left, right, max) {
    max = max || 12; const n = left.length + right.length, c = Array(n).fill(1);
    let best = null;
    (function rec(j) {
      if (best) return;
      if (j === n) { if (isBalanced(left, right, c.slice(0, left.length), c.slice(left.length))) best = c.slice(); return; }
      for (let v = 1; v <= max && !best; v++) { c[j] = v; rec(j + 1); }
    })(0);
    if (!best) return null;
    return { L: best.slice(0, left.length), R: best.slice(left.length) };
  }
  /* rendezett egyenlet kiírása */
  function eq(left, right, co, arrow, marks) {
    marks = marks || {};
    const side = (arr, cc) => arr.map((f, j) => (cc && cc[j] > 1 ? cc[j] + " " : "") + F(f) + (marks[f] || "")).join(" + ");
    return side(left, co && co.L) + " " + (arrow || "→") + " " + side(right, co && co.R);
  }
  const sgn = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
  return { F, atoms, charge, gcd, tally, isBalanced, isMinimal, balance, eq, sgn };
})();
if (typeof module !== "undefined") module.exports = CH;
