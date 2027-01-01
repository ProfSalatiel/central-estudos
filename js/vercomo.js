/* "Ver como" do painel do administrador (admin.html).
   Liga só nesta aba (sessionStorage "ganba-adm:vercomo" = "livre" ou "bloq") e muda só o que aparece na tela:
   - "livre": o progresso de verdade é copiado para a memória e o app.js destrava níveis, medalhas, títulos e o Soberano.
   - "bloq": a tela começa vazia, como para quem acabou de chegar.
   Nada do que se faz neste modo grava no aparelho nem sobe para a conta (o conta.js fica desligado nesta aba).
   Tem que carregar antes do app.js e do conta.js. */
(() => {
  "use strict";
  const CH = "ganba-adm:vercomo";
  let modo = null;
  try {
    const q = new URLSearchParams(location.search).get("vercomo");
    if (q === "livre" || q === "bloq") sessionStorage.setItem(CH, q);
    else if (q === "fora") sessionStorage.removeItem(CH);
    modo = sessionStorage.getItem(CH);
  } catch (e) { modo = null; }
  if (modo !== "livre" && modo !== "bloq") return;
  window.GANBA_VERCOMO = modo;

  const PRE = "central-estudos:";
  /* o que continua indo para o aparelho de verdade: tema, som e o tutorial já visto */
  const PASSA = new Set([PRE + "tema", PRE + "som", PRE + "tut"]);
  const S = Storage.prototype, get0 = S.getItem, set0 = S.setItem, rem0 = S.removeItem, key0 = S.key;
  const len0 = Object.getOwnPropertyDescriptor(S, "length").get;
  const mem = new Map();
  const nosso = (st, k) => st === localStorage && String(k).startsWith(PRE) && !PASSA.has(String(k));
  if (modo === "livre") {
    for (let i = 0; i < len0.call(localStorage); i++) { const k = key0.call(localStorage, i); if (k && nosso(localStorage, k)) mem.set(k, get0.call(localStorage, k)); }
  } else {
    /* bloqueado: sem progresso, mas sem repetir o tutorial de boas-vindas */
  }
  S.getItem = function (k) { return nosso(this, k) ? (mem.has(String(k)) ? mem.get(String(k)) : null) : get0.call(this, k); };
  S.setItem = function (k, v) { if (nosso(this, k)) mem.set(String(k), String(v)); else set0.call(this, k, v); };
  S.removeItem = function (k) { if (nosso(this, k)) mem.delete(String(k)); else rem0.call(this, k); };
  /* para quem percorre o localStorage: as chaves do Ganbá vêm da memória */
  const chaves = st => { const l = []; for (let i = 0; i < len0.call(st); i++) { const k = key0.call(st, i); if (!nosso(st, k)) l.push(k); } if (st === localStorage) l.push(...mem.keys()); return l; };
  S.key = function (i) { return this === localStorage ? (chaves(this)[i] ?? null) : key0.call(this, i); };
  Object.defineProperty(S, "length", { configurable: true, get() { return this === localStorage ? chaves(this).length : len0.call(this); } });

  /* faixa no topo de todas as abas enquanto o modo estiver ligado */
  const faixa = () => {
    if (document.getElementById("vcfaixa")) return;
    const css = document.createElement("style");
    css.textContent = `#vcfaixa{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#FFC94D;color:#4C215D;padding:8px 10px 8px 14px;font:600 14px/1.3 system-ui,sans-serif;padding-top:calc(8px + env(safe-area-inset-top))}
#vcfaixa b{font-weight:800;display:block;font-size:15px}#vcfaixa small{display:block;font-size:12px;opacity:.8}#vcfaixa .vcb{display:flex;gap:6px;flex:none}
#vcfaixa button,#vcfaixa a{border:0;border-radius:10px;padding:8px 10px;min-height:38px;font:700 13px system-ui,sans-serif;text-decoration:none;display:inline-flex;align-items:center}
#vcfaixa .vct{background:#4C215D1A;color:#4C215D}#vcfaixa .vcs{background:#4C215D;color:#fff}
body.vcon header{top:var(--vch,52px)}`;
    document.head.append(css);
    const d = document.createElement("div"); d.id = "vcfaixa"; d.setAttribute("role", "status");
    d.innerHTML = `<span class="vcx"><b>${modo === "livre" ? "Tudo liberado" : "Tudo bloqueado"}</b><small>Modo administrador</small></span><span class="vcb"><button type="button" class="vct" data-vc="${modo === "livre" ? "bloq" : "livre"}">${modo === "livre" ? "Ver bloqueado" : "Ver liberado"}</button><a class="vct" href="admin.html">Painel</a><button type="button" class="vcs" data-vc="fora">Voltar</button></span>`;
    d.addEventListener("click", ev => { const b = ev.target.closest("[data-vc]"); if (!b) return; const v = b.dataset.vc; try { if (v === "fora") sessionStorage.removeItem(CH); else sessionStorage.setItem(CH, v); } catch (e) { } if (location.search) history.replaceState(history.state, "", location.pathname + location.hash); location.reload(); });
    document.body.prepend(d); document.body.classList.add("vcon");
    const mede = () => document.body.style.setProperty("--vch", d.offsetHeight + "px"); mede(); addEventListener("resize", mede);
  };
  if (document.body) faixa(); else document.addEventListener("DOMContentLoaded", faixa);
})();
