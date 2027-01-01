/* Ganbá no computador (pedido dele, 31/12; desenho aprovado 01/01: "Eu amei. Pode montar").
   A partir de 1200 px: menu em pé à esquerda (as mesmas abas do #nav), conteúdo no meio e painéis à direita.
   No topo da direita ficam o texugo, a engrenagem e o som (o .top do cabeçalho muda de lugar e volta quando a tela estreita).
   Ali também vai entrar o barco da Tripulação, quando o app e o banco estiverem prontos.
   Painéis: no Início e nas outras abas, próxima prova, missão do dia, seu texugo e prazos; na ficha, sumário com as partes lidas, grifos e o quiz.
   Modo foco (só na ficha): esconde menu e painéis, letra maior ou menor (zoom), largura do texto, barrinha de leitura; Esc sai.
   Dados: window.GANBA_LADO (js/app.js). Abaixo de 1200 px nada disto aparece e o site fica como no celular. */
(() => {
  "use strict";
  const MQ = matchMedia("(min-width:1200px)"), PRE = "central-estudos:", L = () => window.GANBA_LADO;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(PRE + k); localStorage.setItem(PRE + k, v); } catch (e) { return null; } };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IC = {
    inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    materiais: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
    quizzes: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    revisoes: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    cronograma: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    prazos: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    erros: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    taf: '<circle cx="13" cy="4" r="2"/><path d="M8 21l3-6 3 3v3M6 12l3-4 4 1 3 4h3"/>',
    backup: '<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8"/><path d="M12 12v8M9 15l3-3 3 3"/>',
    sobre: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
  };
  const NOME = { prazos: "Prazos e provas", erros: "Caderno de erros" };
  const header = document.querySelector("header"), top = header && header.querySelector(".top"), casaTop = top && top.parentNode;
  let menu = null, pain = null, foco = null, lig = false;

  function monta() {
    if (lig || !top) return; lig = true;
    menu = document.createElement("div"); menu.className = "gbmenu"; menu.setAttribute("role", "navigation"); menu.setAttribute("aria-label", "Seções");
    const h1 = header.querySelector("h1"), lema = header.querySelector(".lema");
    menu.innerHTML = `<a class="gbmarca" href="#inicio" aria-label="Ganbá, Início">${h1 ? h1.innerHTML : ""}${lema ? lema.outerHTML : ""}</a><div class="gblinks"></div>`;
    pain = document.createElement("aside"); pain.className = "gbpain"; pain.setAttribute("aria-label", "Painel");
    pain.append(top); pain.insertAdjacentHTML("beforeend", '<div class="gbcards" aria-live="polite"></div>');
    document.body.append(menu, pain); document.documentElement.classList.add("gb3");
    pinta();
  }
  function desmonta() {
    if (!lig) return; lig = false; saiFoco();
    casaTop.prepend(top); menu.remove(); pain.remove(); menu = pain = null; document.documentElement.classList.remove("gb3");
  }
  /* as abas vêm do #nav do cabeçalho: mesma ordem, mesmo TAF escondido, mesma aba marcada */
  function links() {
    const box = menu.querySelector(".gblinks"), as = [...document.querySelectorAll("#nav > a, #nlista li:not([hidden]) > a")];
    box.innerHTML = as.map(a => { const k = a.getAttribute("href").slice(1), n = NOME[k] || a.querySelector(".nl")?.textContent || a.textContent;
      return `<a href="#${k}"${a.getAttribute("aria-current") === "page" ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.sobre}</svg><span>${esc(n)}</span></a>`; }).join("");
  }
  const card = (t, corpo, cl = "") => `<section class="gbc ${cl}"><h3>${t}</h3>${corpo}</section>`;
  function cardsGerais(G) {
    let h = "";
    const p = G.provas()[0];
    if (p) { const n = G.diasAte(p.data); h += card("Próxima prova", `<div class="gbbig">${n === 0 ? "Hoje" : n + (n === 1 ? " dia" : " dias")}</div><p>${esc(p.art || "")}${esc(p.nome)} · ${esc(G.br(p.data))}</p>`, "roxo"); }
    const pw = G.poder();
    if (pw && pw.missao) h += card("Missão do dia", `<p>${pw.missao.ganho ? "Cumprida! Volte amanhã para a próxima." : "Treine " + esc(pw.missao.mat)}</p><a class="gbbt" href="#materiais-${esc(pw.id)}">Poder: ${esc(pw.nivel)}</a>`, "roxo");
    else { const s = G.semana(); if (s) h += card("Missão da semana", `<p>${s.ok ? "Completa, " + s.pt + " pontos" : s.pt + " de " + s.tot + " pontos"}</p><div class="gbbar"><i style="width:${s.tot ? Math.round(s.pt / s.tot * 100) : 0}%"></i></div><a class="gbbt" href="#inicio">Ver alvos</a>`, "roxo"); }
    const nv = G.nivel(), f = G.fogo(), d = G.diasEstudo(), img = document.querySelector("#btx .btxi");
    h += card("Seu texugo", `<a class="gbtx" href="#texugo"><span class="gbtxi">${img ? img.innerHTML : ""}</span><span><b>${esc(nv.nome)}</b><br>${f ? f.n + (f.n === 1 ? " dia seguido" : " dias seguidos") : d ? d + (d === 1 ? " dia estudado" : " dias estudados") : "Comece hoje a remar"}</span></a>`);
    const pz = G.prazos().filter(x => G.diasAte(x.data) >= 0).slice(0, 4);
    if (pz.length) h += card("Próximos prazos", `<ul>${pz.map(x => { const n = G.diasAte(x.data); return `<li><span>${esc(x.titulo)}</span><b>${n === 0 ? "hoje" : n === 1 ? "amanhã" : n <= 7 ? n + " dias" : esc(G.br(x.data)).slice(0, 5)}</b></li>`; }).join("")}</ul><a class="gbbt" href="#prazos">Ver todos</a>`);
    return h;
  }
  function cardsFicha(G, c) {
    const ss = G.secoes(c), l = G.leitura(c), at = l && !l.fim && /^s\d+$/.test(l.s || "") ? +l.s.slice(1) : 0, k = c.toLowerCase();
    let h = `<button type="button" class="gbfoco" data-gbfoco><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>Modo foco</button>`;
    if (ss.length) h += card("Nesta ficha", `<ol>${ss.map((s, i) => { const n = i + 1, ok = l && (l.fim || n < at), aq = n === at;
      return `<li class="${ok ? "ok" : ""}${aq ? " aq" : ""}"><a href="#ficha-${k}-s${n}"><i>${ok ? "✓" : n}</i><span>${esc(s.t)}</span></a></li>`; }).join("")}</ol>`);
    const gs = G.grifos(c);
    h += card("Seus grifos nesta ficha", gs.length ? gs.slice(-6).reverse().map(g => `<p class="gbgr">${esc(g.t.length > 140 ? g.t.slice(0, 137) + "…" : g.t)}${g.n ? `<small>Nota: ${esc(g.n)}</small>` : ""}${g.s ? `<small>Parte ${esc(String(g.s).replace(/^s/i, ""))}</small>` : ""}</p>`).join("") : `<p class="gbmu">Segure o mouse num trecho do texto para grifar. Os grifos aparecem aqui.</p>`);
    if (G.quiz && G.quiz(c)) h += card("Depois desta ficha", `<p>Faça o quiz ${esc(c)}-Q para fixar.</p><a class="gbbt" href="#quiz-${k}-q">Fazer o quiz</a>`, "roxo");
    return h;
  }
  function pinta() {
    if (!lig) return; const G = L(); links();
    const box = pain.querySelector(".gbcards"); if (!G) { box.innerHTML = ""; return; }
    try { const v = G.view(); box.innerHTML = v.startsWith("ficha-") && G.ficha() ? cardsFicha(G, G.ficha()) : v.startsWith("quiz-") ? "" : cardsGerais(G); } catch (e) { box.innerHTML = ""; }
    if (foco && !(G.lendo && G.lendo())) saiFoco();
  }

  /* ---------- modo foco ---------- */
  const ZS = [0.9, 1, 1.12, 1.25, 1.4], WS = [["Estreita", 620], ["Média", 760], ["Larga", 920]];
  let zi = Math.min(ZS.length - 1, Math.max(0, +(ls("foco-zoom") || 1))), wi = Math.min(WS.length - 1, Math.max(0, +(ls("foco-largura") || 1)));
  function aplica() {
    const r = document.documentElement.style; r.setProperty("--gbz", ZS[zi]); r.setProperty("--gbw", WS[wi][1] + "px");
    if (!foco) return; foco.querySelector("[data-z='-1']").disabled = zi === 0; foco.querySelector("[data-z='1']").disabled = zi === ZS.length - 1;
    foco.querySelector(".gbzv").textContent = Math.round(ZS[zi] * 100) + "%"; foco.querySelector("[data-w]").textContent = "Largura: " + WS[wi][0];
  }
  function entraFoco() {
    if (foco) return;
    foco = document.createElement("div"); foco.className = "gbfbar"; foco.setAttribute("role", "toolbar"); foco.setAttribute("aria-label", "Modo foco");
    foco.innerHTML = `<div class="gbprog" aria-hidden="true"><i></i></div><div class="gbfin"><b>Modo foco</b><span class="gbsep"></span>
      <button type="button" data-z="-1" aria-label="Letra menor">A−</button><span class="gbzv" aria-live="polite"></span><button type="button" data-z="1" aria-label="Letra maior">A+</button>
      <button type="button" data-w>Largura</button><button type="button" class="gbsai" data-gbsai>Sair <kbd>Esc</kbd></button></div>`;
    document.body.append(foco); document.documentElement.classList.add("gbmfoco"); aplica(); rola();
    foco.querySelector("[data-gbsai]").focus({ preventScroll: true });
  }
  function saiFoco() { if (!foco) return; foco.remove(); foco = null; document.documentElement.classList.remove("gbmfoco"); }
  function rola() { if (!foco) return; const a = document.querySelector("#app [data-ficha]") || document.getElementById("app"), r = a.getBoundingClientRect(), tot = r.height - innerHeight, p = tot > 0 ? Math.min(1, Math.max(0, -r.top / tot)) : 1; foco.querySelector(".gbprog i").style.width = Math.round(p * 100) + "%"; }
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.hasAttribute("data-gbfoco")) return entraFoco();
    if (!foco || !foco.contains(b)) return;
    if (b.hasAttribute("data-gbsai")) return saiFoco();
    if (b.dataset.z) { zi = Math.min(ZS.length - 1, Math.max(0, zi + +b.dataset.z)); ls("foco-zoom", zi); aplica(); rola(); }
    if (b.hasAttribute("data-w")) { wi = (wi + 1) % WS.length; ls("foco-largura", wi); aplica(); rola(); }
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && foco && !document.querySelector("dialog[open]")) { e.preventDefault(); saiFoco(); } });
  addEventListener("scroll", rola, { passive: true });

  document.addEventListener("ganba:tela", pinta);
  const muda = () => MQ.matches ? monta() : desmonta();
  MQ.addEventListener ? MQ.addEventListener("change", muda) : MQ.addListener(muda);
  aplica(); muda();
})();
