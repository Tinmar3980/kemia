/* Közös gyakorló-motor. Feladattípusok: choice · ox · coef · salt.
   A témaoldal: GYAK.start({ key, topic, gens:{1:[fn..],2:[..],3:[..]} }) – minden fn egy feladat-objektumot ad. */
"use strict";
const GYAK = (() => {
  const $ = s => document.querySelector(s);
  const F = CH.F;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  let cfg, level = 1, task, shown, tries, done, ok = 0, all = 0, card;

  function head() {
    return `<div class="eyebrow">${"★".repeat(level)} ${task.tag || cfg.topic}</div><p class="q">${task.q}</p>${task.given ? `<p class="given">${task.given}</p>` : ""}`;
  }
  function tools(main) {
    return `<div class="btns">${main ? `<button class="b main" id="chk">${main}</button>` : ""}
      ${task.steps && task.steps.length ? `<button class="b" id="hint">Segítség: 1. lépés</button>` : ""}
      <button class="b" id="next">Új feladat →</button></div>
      <div class="fb" id="fb" role="status"></div><div class="steps" id="steps"></div>`;
  }
  function hint() {
    if (!task.steps || shown >= task.steps.length) return;
    const [n, h] = task.steps[shown], d = document.createElement("div"); d.className = "step";
    d.innerHTML = `<b class="n">${n}</b>${h}`; $("#steps").appendChild(d); shown++;
    const b = $("#hint"); if (b) { b.textContent = shown < task.steps.length ? `Segítség: ${shown + 1}. lépés` : "Minden lépés látszik"; b.disabled = shown >= task.steps.length; }
  }
  function finish(success, title, msg) {
    const fb = $("#fb"); fb.className = "fb show " + (success ? "ok" : "no");
    fb.innerHTML = `<b>${title}</b>${msg || ""}${task.explain ? `<div class="why">${task.explain}</div>` : ""}`;
    if (success && tries === 1 && shown === 0) ok++;
    all++; done = true; $("#score").textContent = `${ok} / ${all}`;
    const c = $("#chk"); if (c) { c.textContent = "Következő →"; c.disabled = false; c.onclick = next; }
    store.set(cfg.key + "-score", ok + "/" + all);
  }
  function soft(kind, title, msg) { const fb = $("#fb"); fb.className = "fb show " + kind; fb.innerHTML = `<b>${title}</b>${msg || ""}`; }
  function wrong(msg) {
    soft("no", "Még nem.", msg);
    if (tries >= 2 && shown < (task.steps || []).length) hint();
    if (tries >= 4) { while (task.steps && shown < task.steps.length) hint(); finish(false, "Nézd meg a megoldást!", task.solution ? `<br>Helyesen: <b>${task.solution}</b>` : ""); }
  }

  /* ── típusok ── */
  const T = {
    choice() {
      const opts = shuffle(task.opts);
      card.innerHTML = head() + `<div class="opts">${opts.map((o, k) => `<button class="opt" data-k="${k}"><span class="lt">${"ABCDE"[k]}</span><span>${o.h}</span></button>`).join("")}</div>` + tools(null);
      card.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        if (done) return; tries = 1;
        const o = opts[+b.dataset.k];
        card.querySelectorAll(".opt").forEach((x, k) => { x.disabled = true; if (opts[k].ok) x.classList.add("good"); else if (x !== b) x.classList.add("dim"); });
        if (o.ok) finish(true, "Helyes! ✓", o.msg || "");
        else { b.classList.add("badc"); finish(false, "Nem ez.", o.msg ? o.msg : ""); }
      });
    },
    ox() {
      card.innerHTML = head() + `<div class="ans"><label for="in">${task.label || "x ="}</label><input id="in" inputmode="text" autocomplete="off" spellcheck="false" placeholder="pl. +6 vagy −3"></div>
        <div class="fmt">Előjellel írd: +6, −3. Tört is lehet: 8/3.</div>` + tools("Ellenőrzés");
      const go = () => {
        if (done) return next();
        const s = $("#in").value.trim().replace(/−/g, "-").replace(/\s/g, "").replace(",", ".");
        const m = s.match(/^([+-]?)(\d+)(?:\/(\d+))?$/);
        if (!m) { soft("tip", "Számot írj be!", "Például +6, −3 vagy 8/3."); return; }
        const v = (m[1] === "-" ? -1 : 1) * (+m[2]) / (m[3] ? +m[3] : 1); tries++;
        if (Math.abs(v - task.ans) < 1e-9) { if (task.ans > 0 && m[1] !== "+" && !m[3]) { finish(true, "Helyes! ✓", "Apróság: pozitív oxidációs számnál is írd ki az előjelet (+)."); } else finish(true, "Helyes! ✓"); }
        else if (Math.abs(v + task.ans) < 1e-9 && v !== 0) wrong("Az érték jó, de az előjel fordított! Nézd meg, mi pozitív és mi negatív az egyenletben.");
        else wrong(task.wrongMsg || "Írd fel az egyenletet: az ismert atomok értéke + x = a részecske töltése.");
      };
      $("#chk").onclick = go; $("#in").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
    },
    coef() {
      const L = task.left, R = task.right, cL = L.map(() => 1), cR = R.map(() => 1);
      const sp = (f, side, j) => `<div class="sp"><div class="ctl"><button data-s="${side}" data-j="${j}" data-d="-1" aria-label="${F(f)} együttható csökkentése">−</button><output id="o${side}${j}">1</output><button data-s="${side}" data-j="${j}" data-d="1" aria-label="${F(f)} együttható növelése">+</button></div><span class="f">${F(f)}</span></div>`;
      card.innerHTML = head() + `<div class="eqrow">${L.map((f, j) => sp(f, "L", j)).join('<span class="op">+</span>')}<span class="op">→</span>${R.map((f, j) => sp(f, "R", j)).join('<span class="op">+</span>')}</div>
        <table class="tally" id="tal"></table><div class="fmt">A táblázat élőben számolja az atomokat a két oldalon.</div>` + tools("Ellenőrzés");
      const draw = () => {
        const t = CH.tally(L, R, cL, cR), keys = [...new Set([...Object.keys(t.L), ...Object.keys(t.R)])];
        const hasQ = [...L, ...R].some(f => CH.charge(f));
        $("#tal").innerHTML = `<tr><th></th>${keys.map(k => `<th>${k}</th>`).join("")}${hasQ ? "<th>töltés</th>" : ""}</tr>` +
          ["L", "R"].map(s => `<tr><th>${s === "L" ? "bal" : "jobb"}</th>${keys.map(k => `<td class="${t.L[k] === t.R[k] ? "okc" : "noc"}">${t[s][k] || 0}</td>`).join("")}${hasQ ? `<td class="${t.qL === t.qR ? "okc" : "noc"}">${CH.sgn(s === "L" ? t.qL : t.qR)}</td>` : ""}</tr>`).join("");
      };
      card.querySelectorAll(".sp button").forEach(b => b.onclick = () => {
        if (done) return; const arr = b.dataset.s === "L" ? cL : cR, j = +b.dataset.j;
        arr[j] = Math.max(1, Math.min(30, arr[j] + +b.dataset.d)); $(`#o${b.dataset.s}${j}`).textContent = arr[j]; draw();
      });
      draw();
      $("#chk").onclick = () => {
        if (done) return next(); tries++;
        if (CH.isBalanced(L, R, cL, cR)) {
          if (CH.isMinimal([...cL, ...cR])) finish(true, "Rendezett! ✓", "");
          else { tries--; soft("tip", "Majdnem!", "Rendezett, de egyszerűsíthető: oszd el minden együtthatót a legnagyobb közös osztóval."); }
        } else {
          const t = CH.tally(L, R, cL, cR), bad = [...new Set([...Object.keys(t.L), ...Object.keys(t.R)])].filter(k => t.L[k] !== t.R[k]);
          wrong(bad.length ? `Még nem egyezik: <b>${bad.join(", ")}</b>. ${task.coefTip || "Kezdd a legbonyolultabb anyaggal, a H-t és az O-t hagyd utoljára."}` : "Az atomok rendben, de a töltések nem egyeznek!");
        }
      };
    },
    salt() {
      const c = task.cat, a = task.an; let p = 1, q = 1;
      const sp = (id, lab) => `<div class="sp"><div class="ctl"><button data-id="${id}" data-d="-1" aria-label="${lab} csökkentése">−</button><output id="${id}">1</output><button data-id="${id}" data-d="1" aria-label="${lab} növelése">+</button></div></div>`;
      card.innerHTML = head() + `<div class="salt"><div class="box"><div class="ion">${F(c.f)}</div><div class="fmt">hány darab?</div>${sp("p", "kation")}</div>
        <div class="box"><div class="ion">${F(a.f)}</div><div class="fmt">hány darab?</div>${sp("q", "anion")}</div></div>
        <div class="big" id="sf"></div><div class="chg" id="sc"></div>` + tools("Ellenőrzés");
      const draw = () => { $("#p").textContent = p; $("#q").textContent = q; $("#sf").textContent = F(saltFormula(c, a, p, q));
        const s = p * c.z + q * a.z; $("#sc").innerHTML = `töltések: ${p}·(${CH.sgn(c.z)}) + ${q}·(${CH.sgn(a.z)}) = <b>${CH.sgn(s) || 0}</b>`; };
      card.querySelectorAll(".sp button").forEach(b => b.onclick = () => { if (done) return; if (b.dataset.id === "p") p = Math.max(1, Math.min(6, p + +b.dataset.d)); else q = Math.max(1, Math.min(6, q + +b.dataset.d)); draw(); });
      draw();
      $("#chk").onclick = () => {
        if (done) return next(); tries++;
        const s = p * c.z + q * a.z;
        if (s !== 0) wrong(s > 0 ? "Több a pozitív töltés – kell még anion, vagy kevesebb kation." : "Több a negatív töltés – kell még kation, vagy kevesebb anion.");
        else if (CH.gcd(p, q) !== 1) { tries--; soft("tip", "Semleges, de egyszerűsíthető!", "A képletben a legkisebb arány szerepel (pl. CaSO₄, nem Ca₂(SO₄)₂)."); }
        else finish(true, "Helyes! ✓", ` <b>${F(saltFormula(c, a, p, q))}</b>${task.name ? " – " + task.name : ""}`);
      };
    },
  };
  function saltFormula(c, a, p, q) {
    const part = (ion, n) => { const b = ion.f.split("^")[0]; return n === 1 ? b : (ion.poly ? `(${b})${n}` : b + n); };
    return part(c, p) + part(a, q);
  }

  function next() {
    task = pick(cfg.gens[level])(); shown = 0; tries = 0; done = false;
    card.innerHTML = ""; T[task.type]();
    const n = $("#next"); if (n) n.onclick = next;
    const h = $("#hint"); if (h) h.onclick = hint;
  }
  function start(c) {
    cfg = c; card = $("#card");
    const l = +store.get(cfg.key + "-lv"); if (l >= 1 && l <= 3) level = l;
    document.querySelectorAll(".lv button").forEach(b => {
      b.setAttribute("aria-pressed", +b.dataset.lv === level);
      b.onclick = () => { level = +b.dataset.lv; store.set(cfg.key + "-lv", level); document.querySelectorAll(".lv button").forEach(x => x.setAttribute("aria-pressed", x === b)); next(); };
    });
    const t = store.get("tg-theme"); if (t) document.documentElement.dataset.theme = t;
    $("#theme").onclick = () => {
      const cur = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const nx = cur === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = nx; store.set("tg-theme", nx);
    };
    next();
  }
  return { start, pick, shuffle, saltFormula, F };
})();
