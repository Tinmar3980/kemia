/* Jelszókapu a tehetséggondozó részhez. A jelszó nincs a kódban, csak az SHA-256 lenyomata.
   Megjegyzés: statikus oldalon ez kapu, nem titkosítás – az anyag nem bizalmas, a cél, hogy ne kattintson be bárki. */
(function () {
  var H = "31f98205da01d64fb94465ebd5ee5323a2a77f8dc26028a64afe25e1c6f6e4d6", K = "tg-kapu";
  var ok = false;
  try { localStorage.removeItem(K); } catch (e) {}          // a korábbi, végleges megjegyzés törlése
  try { ok = sessionStorage.getItem(K) === H; } catch (e) {} // csak az adott böngészőlapon érvényes
  window.tgKilep = function () { try { sessionStorage.removeItem(K); } catch (e) {} location.href = "../index.html"; };
  if (ok) return;
  var st = document.createElement("style");
  st.id = "kapu-css";
  st.textContent =
    "body>*:not(#kapu){display:none!important}" +
    "#kapu{min-height:100dvh;display:grid;place-items:center;padding:16px}" +
    "#kapu form{width:min(380px,100%);background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:24px 20px;box-shadow:var(--shadow);display:grid;gap:12px}" +
    "#kapu .lk{font-size:2rem;line-height:1}" +
    "#kapu h1{font:700 1.3rem Sora,system-ui,sans-serif;letter-spacing:-.02em}" +
    "#kapu p{color:var(--muted);font-size:.95rem}" +
    "#kapu input{border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:12px;padding:12px;font:inherit;font-size:1.05rem;min-height:48px;width:100%}" +
    "#kapu input:focus{border-color:var(--accent);outline:none}" +
    "#kapu button{border:0;border-radius:12px;padding:12px;font:inherit;font-weight:700;min-height:48px;background:var(--accent);color:var(--bg);cursor:pointer}" +
    "#kapu .err{color:var(--bad);font-size:.9rem;min-height:1.2em}" +
    "#kapu a{color:var(--muted);font-size:.9rem;text-align:center}";
  document.head.appendChild(st);

  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }

  document.addEventListener("DOMContentLoaded", function () {
    var box = document.createElement("div");
    box.id = "kapu";
    box.innerHTML =
      '<form autocomplete="on">' +
      '<div class="lk" aria-hidden="true">🔒</div>' +
      "<h1>Tehetséggondozó rész</h1>" +
      "<p>Ez a rész jelszóval nyílik. A jelszót a tanártól kapod.</p>" +
      '<label for="kapu-pw" style="font-weight:700">Jelszó</label>' +
      '<input id="kapu-pw" type="password" autocomplete="current-password" required>' +
      '<div class="err" role="alert"></div>' +
      '<button type="submit">Belépés</button>' +
      '<a href="../index.html">← Vissza a főoldalra</a>' +
      "</form>";
    document.body.appendChild(box);
    var inp = box.querySelector("input"), err = box.querySelector(".err");
    inp.focus();
    box.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var pw = inp.value.trim();
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw)).then(function (d) {
        if (hex(d) === H) {
          try { sessionStorage.setItem(K, H); } catch (x) {}
          box.remove();
          var c = document.getElementById("kapu-css"); if (c) c.remove();
          window.scrollTo(0, 0);
        } else {
          err.textContent = "Hibás jelszó. Próbáld újra!";
          inp.select();
        }
      });
    });
  });
})();
