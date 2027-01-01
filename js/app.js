/* Ganbá - site estático. Progresso salvo só no aparelho (localStorage). */
(() => {
"use strict";

const SOM = window.SOM || { toca() { }, troca: () => false, ligado: () => false, tem: false }; // js/som.js; se ele não carregar, o app segue sem som
const KEY = "central-estudos:v1";
const L = "ABCDE", MINQ = 4, INT = [1, 7, 30];
const METAS0 = { barra: 4, abdominal: 35, flexao: 20, corrida: 2200 };
const TESTES = [["barra", "Barra fixa", "rep."], ["abdominal", "Abdominal em 1 min", "rep."], ["flexao", "Flexão de braço", "rep."], ["corrida", "Corrida em 12 min", "m"]];
const TABS = ["inicio", "materiais", "quizzes", "revisoes", "erros", "texugo", "desempenho", "conquistas", "aprovacoes", "cronograma", "prazos", "taf", "backup", "sobre", "historia", "legenda"];

const app = document.getElementById("app");
/* desenhos (js/visual.js). Se o navegador guardou um index.html antigo, sem esse arquivo, o app funciona sem os desenhos até a próxima visita */
const VISUAL = window.VISUAL || { visual: () => null, cena: (x, dentro) => dentro, festa: () => { } };

/* ---------- utilidades ---------- */
const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const hoje = () => iso(new Date());
const parseD = s => { const [a, m, d] = String(s).split("-").map(Number); return new Date(a, (m || 1) - 1, d || 1); };
const addD = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const br = s => { if (!s) return ""; const [a, m, d] = String(s).slice(0, 10).split("-"); return d + "/" + m + "/" + a; };
const diasAte = s => Math.round((parseD(s) - parseD(hoje())) / 864e5);
const base = c => String(c || "").split("-")[0].toUpperCase();
const url = u => /^https:\/\//.test(u || "") ? u : "";
const mm = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + pad(m) : m) + ":" + pad(x); };
const virg = n => String(n).replace(".", ",");
const embaralha = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- dados do aparelho ---------- */
let semStorage = false;
/* objetivo que a pessoa escreve para a meta dela (D.crono.objetivo) e recados do texugo no caminho (cada um sai uma vez: D.crono.marcos) */
const limpaObj = x => typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, 50).trim() : "";
const EXOBJ = ["Passar na PM", "Meu primeiro concurso", "Estar em dia quando sair o edital"];
const MARCOS = { 25: "Já saiu da margem. O rio é seu.", 50: "Metade do rio ficou para trás.", 75: "Já dá para ver a outra margem." };
function vazio() { return { versao: 1, progresso: {}, tentativas: [], erros: [], taf: { metas: { ...METAS0 }, registros: [] }, crono: null, estudos: [], flash: {}, leituras: {}, grifos: [], missoes: [], missaoDia: [], consigo: {}, conquistas: [], nomeOk: false, aprov: [], aprovResp: {} }; }
function normaliza(d) {
  const v = vazio();
  if (!d || typeof d !== "object") return v;
  return {
    versao: 1,
    progresso: d.progresso && typeof d.progresso === "object" ? d.progresso : {},
    tentativas: Array.isArray(d.tentativas) ? d.tentativas : [],
    erros: Array.isArray(d.erros) ? d.erros : [],
    taf: { metas: { ...METAS0, ...(d.taf?.metas || {}) }, registros: Array.isArray(d.taf?.registros) ? d.taf.registros : [] },
    estudos: Array.isArray(d.estudos) ? d.estudos.filter(e => e && e.id && /^\d{4}-\d{2}-\d{2}$/.test(e.data || "")) : [],
    flash: d.flash && typeof d.flash === "object" && !Array.isArray(d.flash) ? d.flash : {},
    leituras: d.leituras && typeof d.leituras === "object" && !Array.isArray(d.leituras) ? d.leituras : {},
    consigo: d.consigo && typeof d.consigo === "object" && !Array.isArray(d.consigo) ? Object.fromEntries(Object.entries(d.consigo).filter(([k, v]) => /^[A-Z]+\d+$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, v.filter(x => typeof x === "string" && x)]).filter(([, v]) => v.length)) : {},
    conquistas: Array.isArray(d.conquistas) ? d.conquistas.filter(x => x && typeof x.id === "string" && /^[\w-]+$/.test(x.id) && (typeof x.em === "string" || x.em && typeof x.em === "object")) : [],
    missaoDia: Array.isArray(d.missaoDia) ? d.missaoDia.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.id || "") && typeof x.c === "string" && /^[A-Z]+\d+$/.test(x.c)).slice(-90).map(x => ({ id: x.id, g: String(x.g || ""), c: x.c, ...(typeof x.ganho === "string" ? { ganho: x.ganho } : {}) })) : [],
    missoes: Array.isArray(d.missoes) ? d.missoes.filter(m => m && /^\d{4}-\d{2}-\d{2}$/.test(m.id || "") && Array.isArray(m.alvos)).map(m => ({ ...m, ganhos: m.ganhos && typeof m.ganhos === "object" ? m.ganhos : {} })) : [],
    grifos: Array.isArray(d.grifos) ? d.grifos.filter(g => g && typeof g.id === "string" && /^[\w-]+$/.test(g.id) && typeof g.c === "string" && Array.isArray(g.p) && g.p.length && g.p.every(x => x && typeof x.t === "string" && x.t && Number.isInteger(x.b) && Number.isInteger(x.o) && x.o >= 0)).map(g => ({ ...g, n: typeof g.n === "string" ? g.n : "" })) : [],
    nomeOk: d.nomeOk === true,
    aprov: Array.isArray(d.aprov) ? d.aprov.filter(x => x && typeof x.id === "string" && typeof x.c === "string" && x.c.trim() && /^\d{4}-\d{2}-\d{2}$/.test(x.ap || "")).map(x => ({ id: x.id.slice(0, 40), c: x.c.slice(0, 120), cargo: typeof x.cargo === "string" ? x.cargo.slice(0, 120) : "", ap: x.ap, po: /^\d{4}-\d{2}-\d{2}$/.test(x.po || "") ? x.po : "", ...(/^\d{4}-\d{2}-\d{2}$/.test(x.p || "") ? { p: x.p } : {}) })) : [],
    aprovResp: d.aprovResp && typeof d.aprovResp === "object" && !Array.isArray(d.aprovResp) ? Object.fromEntries(Object.entries(d.aprovResp).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && ["espera", "ok", "nao"].includes(v))) : {},
    crono: d.crono && typeof d.crono === "object" && d.crono.dias && typeof d.crono.dias === "object"
      ? { modelo: d.crono.modelo || "", dias: d.crono.dias, feitos: d.crono.feitos && typeof d.crono.feitos === "object" ? d.crono.feitos : {}, ...(d.crono.auto && typeof d.crono.auto === "object" ? { auto: d.crono.auto } : {}), ...(limpaObj(d.crono.objetivo) ? { objetivo: limpaObj(d.crono.objetivo) } : {}), ...(Array.isArray(d.crono.marcos) ? { marcos: d.crono.marcos.filter(n => MARCOS[n]) } : {}) } : null
  };
}
function carregaLocal() {
  try { return normaliza(JSON.parse(localStorage.getItem(KEY) || "null")); }
  catch (e) { semStorage = true; return vazio(); }
}
let D = carregaLocal();
function salva() {
  try { localStorage.setItem(KEY, JSON.stringify(D)); return true; }
  catch (e) { semStorage = true; aviso("Não foi possível salvar neste aparelho. Baixe um backup em Backup."); return false; }
}
function aviso(t, volta) {
  let el = document.getElementById("toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "aviso"; el.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:9;max-width:600px;margin:0 auto"; document.body.appendChild(el); }
  el.textContent = t;
  if (volta) { const b = document.createElement("button"); b.type = "button"; b.textContent = "Desfazer"; b.onclick = () => { el.remove(); volta(); }; el.appendChild(b); }
  clearTimeout(aviso.t); aviso.t = setTimeout(() => el.remove(), 5000);
}

/* ---------- conteúdo compartilhado (arquivos do site) ---------- */
let QUIZ = {}, LISTA = [], MAT = [], PRZ = [], FALHAS = [], CRONOS = [], GRUPOS = [], CONC = [], FCS = [], FICHAS = [];
async function jget(u) { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(u + " (" + r.status + ")"); return r.json(); }
function validaQuiz(d) {
  if (!d || !Array.isArray(d.questoes)) return null;
  const qs = d.questoes.filter(q => q && typeof q.q === "string" && Array.isArray(q.o) && q.o.length >= 2 && q.o.length <= 5 && Number.isInteger(q.c) && q.c >= 0 && q.c < q.o.length);
  return qs.length ? { ...d, questoes: qs, invalidas: d.questoes.length - qs.length } : null;
}
async function carregaConteudo() {
  let idx = [];
  try { idx = await jget("quizzes/index.json"); } catch (e) { FALHAS.push("quizzes/index.json"); }
  [MAT, PRZ] = await Promise.all([jget("materiais.json").catch(() => (FALHAS.push("materiais.json"), [])), jget("prazos.json").catch(() => (FALHAS.push("prazos.json"), []))]);
  if (!Array.isArray(MAT)) MAT = []; if (!Array.isArray(PRZ)) PRZ = [];
  CRONOS = await jget("cronogramas/index.json").catch(() => []); if (!Array.isArray(CRONOS)) CRONOS = [];
  [GRUPOS, CONC, FCS] = await Promise.all([jget("grupos.json").catch(() => []), jget("concursos.json").catch(() => []), jget("flashcards.json").catch(() => (FALHAS.push("flashcards.json"), []))]);
  FICHAS = await jget("fichas.json").catch(() => []); if (!Array.isArray(FICHAS)) FICHAS = [];
  FCS = Array.isArray(FCS) ? FCS.filter(x => x && typeof x.id === "string" && cartoesDe(x).length) : [];
  GRUPOS = Array.isArray(GRUPOS) ? GRUPOS.filter(g => g && typeof g.id === "string" && g.nome) : [];
  CONC = Array.isArray(CONC) ? CONC.filter(c => c && typeof c.id === "string" && c.nome) : [];
  await Promise.all((Array.isArray(idx) ? idx : []).map(async x => {
    if (!x || !x.id || !x.arquivo) return;
    const arq = /\//.test(x.arquivo) ? x.arquivo : "quizzes/" + x.arquivo;
    try {
      const d = validaQuiz(await jget(arq));
      if (!d) { FALHAS.push(arq + " (sem questões válidas)"); return; }
      if (d.invalidas) FALHAS.push(arq + " (" + d.invalidas + " questão(ões) com formato inválido foram ignoradas)");
      QUIZ[x.id] = { ...d, id: x.id, titulo: d.titulo || x.titulo || x.id, desde: x.desde || d.desde || "" };
    } catch (e) { FALHAS.push(arq); }
  }));
  LISTA = Object.values(QUIZ).sort((a, b) => a.id < b.id ? -1 : 1);
}
const quizPorHash = h => LISTA.find(q => q.id.toLowerCase() === h);
const nomeMat = c => (MAT.find(m => String(m.codigo).toUpperCase() === base(c)) || {}).titulo || base(c);

/* ---------- sessão de quiz ---------- */
let play = null, tick = null;
const tempo = () => play ? play.elapsed + (play.t0 ? (Date.now() - play.t0) / 1000 : 0) : 0;
const letra = (k, idx) => L[play.perm[k].indexOf(idx)];
const txtAlt = (k, idx) => idx === null || idx === undefined ? "(em branco)" : letra(k, idx) + ") " + play.items[k].o[idx];

function novaSessao(q, modo, p) {
  const n = q.questoes.length;
  const okP = p && Array.isArray(p.ord) && p.ord.length === n && p.ord.every(j => Number.isInteger(j) && j >= 0 && j < n) &&
    Array.isArray(p.perm) && p.perm.length === n && p.perm.every((pm, k) => Array.isArray(pm) && pm.length === q.questoes[p.ord[k]].o.length);
  if (p && !okP) p = null; // o quiz mudou desde a última vez: começa de novo
  const ord = p ? p.ord.slice() : q.ordemFixa ? [...Array(n).keys()] : embaralha(n);
  const items = ord.map(j => ({ ...q.questoes[j], j, qid: q.id }));
  return {
    qid: q.id, titulo: q.titulo, modo: p ? p.modo : modo, minq: +q.minq || MINQ, salvar: true,
    items, ord, perm: p ? p.perm.map(x => x.slice()) : items.map(it => embaralha(it.o.length)),
    i: p ? Math.min(p.i || 0, n - 1) : 0,
    ans: Array.from({ length: n }, (_, k) => { const a = p?.ans?.[k]; return Number.isInteger(a) && a >= 0 && a < items[k].o.length ? a : null; }),
    chute: Array.from({ length: n }, (_, k) => !!p?.chute?.[k]),
    risc: Array.from({ length: n }, (_, k) => Array.isArray(p?.risc?.[k]) ? p.risc[k].slice() : []),
    mot: Array.from({ length: n }, (_, k) => MOT[p?.mot?.[k]] ? p.mot[k] : null),
    elapsed: p ? +p.elapsed || 0 : 0, t0: Date.now(), hint: false, fim: false, confirmar: false
  };
}
function sessaoAvulsa(titulo, modo, items, qid) {
  return {
    qid: qid || (modo === "revisao" ? "REVISÃO" : "REFAZER"), titulo, modo, minq: MINQ, salvar: false,
    items, perm: items.map(it => it.flash ? [] : embaralha(it.o.length)),
    i: 0, ans: Array(items.length).fill(null), chute: Array(items.length).fill(false), risc: items.map(() => []),
    show: [], elapsed: 0, t0: Date.now(), hint: false, fim: false
  };
}
function salvaProgresso() {
  if (!play || !play.salvar || play.fim) return;
  if (play.sim) { D.progresso[play.qid] = { sim: true, grupo: play.sim.gid, itens: play.items.map(chaveIt), blocos: play.items.map(x => x.b), perm: play.perm, i: play.i, ans: play.ans, chute: play.chute, risc: play.risc, elapsed: Math.round(tempo()), quando: new Date().toISOString() }; return salva(); }
  D.progresso[play.qid] = { modo: play.modo, ord: play.ord, perm: play.perm, i: play.i, ans: play.ans, chute: play.chute, risc: play.risc, mot: lista(play.mot), elapsed: Math.round(tempo()), quando: new Date().toISOString() };
  salva();
}
function encerra() { if (play && play.rv && !play.fim) fechaRev(play.i); if (play && !play.fim) salvaProgresso(); clearInterval(tick); play = null; }
const prova = () => play.modo === "prova";
const corrigeNaHora = () => play.modo !== "prova";

function iniciaRelogio() {
  clearInterval(tick);
  tick = setInterval(() => {
    const el = document.getElementById("timer");
    if (!play || play.fim || !el) { clearInterval(tick); return; }
    const t = tempo(), alvo = play.items.length * play.minq * 60;
    el.textContent = mm(t) + " de " + mm(alvo);
    el.classList.toggle("over", t > alvo);
  }, 1000);
}
document.addEventListener("visibilitychange", () => {
  if (!play || play.fim) return;
  if (document.hidden) { play.elapsed = tempo(); play.t0 = null; salvaProgresso(); }
  else play.t0 = Date.now();
});
addEventListener("pagehide", () => { if (play && !play.fim) salvaProgresso(); });

/* ---------- avisar erro ----------
   Abre o WhatsApp do autor com a mensagem pronta; quem envia é a pessoa. Nada é mandado sozinho e nada do progresso dela vai junto. Para trocar o número, mudar ZAP (55, DDD e número); vazio tira os botões. */
const ZAP = "5591984499050";
const zapUrl = l => `https://wa.me/${ZAP}?text=${encodeURIComponent(l.filter(x => x !== null).join("\n"))}`;
const semMarca = x => String(x || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(), curto_ = (x, n) => x.length > n ? x.slice(0, n).replace(/\s\S*$/, "") + "…" : x;
const ZICO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4h13l-3 4.500 3 4.500H5"/></svg>`;
/* na questão: matéria, quiz, número da questão no quiz e o começo do enunciado; o gabarito só depois de respondida */
function zapQuestao(it, vista) {
  if (!ZAP) return "";
  const qid = it.qid || play.qid, n = +String(chaveIt(it)).split(":").pop() + 1;
  return `<p class="zap"><a href="${esc(zapUrl(["Oi, Salatiel! Achei um erro no Ganbá.", "", "Matéria: " + nomeMat(qid), "Questão: " + qid + (n > 0 ? ", número " + n : "") + (it.s ? " (" + it.s + ")" : ""), "\"" + curto_(semMarca(it.q), 180) + "\"", vista ? "Resposta que o site dá como certa: " + curto_(semMarca(it.o[it.c]), 140) : null, "", "O que está errado: "]))}" target="_blank" rel="noopener">${ZICO}Avisar erro nesta questão</a></p>`;
}
/* na ficha: a seção em que a pessoa está entra na mensagem na hora do toque */
const zapFicha = (d, x) => ZAP ? `<a data-zapf="${esc(d.codigo)}" href="${esc(zapUrl(["Oi, Salatiel! Achei um erro na ficha " + d.codigo + " do Ganbá.", "", "O que está errado: "]))}" target="_blank" rel="noopener" ${x || ""}>${ZICO}<span>Avisar erro nesta ficha</span></a>` : "";
document.addEventListener("click", e => {
  const a = e.target.closest("a[data-zapf]"); if (!a) return;
  const c = a.dataset.zapf, s = a.closest("#flista") ? (document.getElementById("fonde") || {}).textContent || "" : "";
  a.href = zapUrl(["Oi, Salatiel! Achei um erro na ficha " + c + " do Ganbá.", "Matéria: " + nomeMat(c), s && !/começo|Chegou/.test(s) ? "Seção: " + s : null, "", "O trecho com erro: ", "O que está errado: "]);
}, true);

function telaQuestao() {
  const its = play.items, i = play.i, it = its[i];
  if (it.flash) return telaFlash(it, i);
  const an = motAntes(i), a = play.ans[i], corrigida = corrigeNaHora() && a !== null, risc = play.risc[i] || [];
  const alvo = its.length * play.minq * 60;
  const rot = play.sim ? "Treino" : play.modo === "revisao" ? play.rot || "Revisão rápida" : play.modo === "refazer" ? "Revanche" : play.modo === "prova" ? "Modo prova" : play.nome ? "Desafio do nome" : "Modo estudo";
  const respondidas = play.ans.filter(x => x !== null).length;
  let h = `<div class="card"><div class="qhead"><span>${play.sim ? `<b>${esc(play.sim.blocos[it.b]?.nome || "")}</b>` : `${cod(it.s || it.qid)}${esc(it.t || "")}`}</span>
    <span>${rot} · ${i + 1} de ${its.length}${prova() ? ` · <span class="timer ${tempo() > alvo ? "over" : ""}" id="timer">${mm(tempo())} de ${mm(alvo)}</span>` : ""}</span></div>
    <div class="q">${i + 1}. ${esc(it.q)}</div>${an && !corrigida ? `<div class="box hint volta">${MOT[an.m].a}${an.m === "nao_sabia" && lerSec(it.s) ? `<div class="row">${lerSec(it.s)}</div>` : ""}</div>` : ""}<div class="opts">`;
  play.perm[i].forEach((k, pos) => {
    let c = "";
    if (corrigida) { if (k === it.c) c = "ok"; else if (k === a) c = "bad"; }
    else if (k === a || !prova() && play.conf === i + ":" + k) c = "sel";
    if (risc.includes(k)) c += " riscada";
    h += `<div class="orow"><button class="opt ${c}" data-alt="${k}" ${corrigida ? "disabled" : ""} aria-pressed="${k === a}"><b>${L[pos]}</b><span>${esc(it.o[k])}</span></button>${corrigida ? "" : `<button class="risc" data-risc="${k}" aria-pressed="${risc.includes(k)}" aria-label="Riscar alternativa ${L[pos]}">✕</button>`}</div>`;
  });
  h += `</div>`;
  if (!corrigida && !prova() && play.hint && it.h) h += `<div class="box hint"><strong>Dica:</strong> ${esc(it.h)}</div>`;
  if (!corrigida && an && an.m === "pressa" && play.conf && play.conf.startsWith(i + ":")) h += `<p class="muted" role="status" style="margin:8px 0 0">Toque de novo na mesma alternativa para confirmar.</p>`;
  if (corrigida) h += `<div class="box ${a === it.c ? "good" : "wrong"}"><strong>${a === it.c ? (play.chute[i] ? "Certo, mas no chute." : "Certo!") : "Errado."}</strong> Resposta: ${letra(i, it.c)}.${it.e ? " " + esc(it.e) : ""}</div>`;
  if (corrigida && an && an.m === "confundi" && an.marquei) h += `<div class="box hint"><strong>Não confunda</strong><span class="par"><span>Você marcou da outra vez: ${esc(semLetra(an.marquei))}</span><span>O certo: ${esc(it.o[it.c])}</span></span></div>`;
  if (corrigida && a !== it.c) h += motBox(i);
  if (corrigida && a !== it.c && lerSec(it.s)) h += `<div class="row">${lerSec(it.s)}</div>`;
  h += `<div class="row"><button class="btn chute" data-act="chute" aria-pressed="${play.chute[i]}">${play.chute[i] ? "✓ Chutei" : "Chutei"}</button>`;
  if (prova()) {
    if (i > 0) h += `<button class="btn" data-act="ant">Anterior</button>`;
    h += i + 1 < its.length ? `<button class="btn main" data-act="prox">Próxima</button><button class="btn" data-act="fim">Finalizar</button>` : `<button class="btn main" data-act="fim">Finalizar</button>`;
  } else if (corrigida) {
    h += `<button class="btn main" data-act="prox">${i + 1 < its.length ? "Próxima" : "Ver resultado"}</button>`;
  } else if (it.h) {
    h += `<button class="btn" data-act="dica">${play.hint ? "Esconder dica" : "Ver dica"}</button>`;
  }
  h += `<button class="btn" data-act="sair">${play.salvar ? "Sair (continua depois)" : "Sair"}</button></div>`;
  if (prova()) {
    if (play.confirmar) {
      const br_ = play.ans.map((x, k) => x === null ? k + 1 : 0).filter(Boolean);
      h += `<div class="aviso" style="margin-top:12px"><strong>${br_.length ? br_.length + " questão(ões) em branco:" : "Tudo respondido."}</strong> ${br_.length ? br_.join(", ") + "." : ""} Finalizar a prova agora?<div class="row"><button class="btn main sm" data-act="confirma">Finalizar mesmo assim</button><button class="btn sm" data-act="volta">Voltar à prova</button></div></div>`;
    }
    h += `<p class="muted" style="margin-bottom:0">${respondidas} de ${its.length} respondidas. Dá para trocar a resposta até finalizar (toque de novo para deixar em branco).</p>
      <div class="mapa" aria-label="Ir para a questão">${its.map((_, k) => `<button data-ir="${k}" class="${play.ans[k] !== null ? "r" : ""} ${k === i ? "at" : ""} ${play.chute[k] ? "c" : ""}" aria-label="Questão ${k + 1}${play.ans[k] !== null ? ", respondida" : ", em branco"}">${k + 1}</button>`).join("")}</div>`;
  }
  h += zapQuestao(it, corrigida);
  app.innerHTML = h + `</div>`;
  if (prova()) iniciaRelogio();
}
function telaFlash(it, i) {
  const e = it.erro, sh = play.show[i];
  app.innerHTML = `<div class="card"><div class="qhead"><span>${cod(e.codigo)}${esc(e.assunto)}</span><span>${esc(play.rot || "Revisão rápida")} · ${i + 1} de ${play.items.length}</span></div>
  <div class="q">${esc(e.enunciado || "Lembra da regra deste erro?")}</div><p class="muted">Você marcou: ${esc(e.marquei || "-")}</p>
  ${sh ? `<div class="box hint"><strong>Certo:</strong> ${esc(e.certo || "-")}${e.explicacao ? "\n" + esc(e.explicacao) : ""}</div>
  <div class="row"><button class="btn main" data-flash="1">Lembrei</button><button class="btn" data-flash="0">Não lembrei</button><button class="btn" data-act="sair">Sair</button></div>`
    : `<div class="row"><button class="btn main" data-act="mostrar">Mostrar resposta</button><button class="btn" data-act="sair">Sair</button></div>`}</div>`;
}

function finaliza() {
  play.elapsed = tempo(); play.t0 = null; play.fim = true; clearInterval(tick);
  const its = play.items;
  play.ok = its.map((it, k) => it.flash ? !!play.flashOk?.[k] : play.ans[k] === it.c);
  if (play.nome && !D.nomeOk) { D.nomeOk = true; salva(); }
  if (play.rv) salvaRev();
  if (play.salvar && !play.gravado) {
    const d = hoje(), secoes = {};
    its.forEach((it, k) => { const s = it.s || it.qid; (secoes[s] = secoes[s] || { a: 0, t: 0 }).t++; if (play.ok[k]) secoes[s].a++; });
    const nch = its.filter((_, k) => play.chute[k]).length, nchOk = its.filter((_, k) => play.chute[k] && play.ok[k]).length;
    D.tentativas.push({ id: uid(), quiz: play.qid, titulo: play.titulo, modo: play.modo, data: d, quando: new Date().toISOString(), tempo: Math.round(play.elapsed), acertos: play.ok.filter(Boolean).length, total: its.length, chutes: nch, acertosNoChute: nchOk, emBranco: play.ans.filter(a => a === null).length, secoes,
      ...(play.sim ? { simulado: true, grupo: play.sim.gid, parcial: !!play.sim.parcial, itens: its.map(chaveIt), blocos: simPlacar(play.ok).map(({ nome, a, t }) => ({ nome, a, t })), nota: play.sim.parcial ? null : simNota(play.ok).nota } : {}) });
    its.forEach((it, k) => {
      const a = play.ans[k];
      let tipo = null;
      if (a === null) tipo = "em branco";
      else if (!play.ok[k]) tipo = play.chute[k] ? "erro no chute" : "erro";
      else if (play.chute[k]) tipo = "acerto no chute";
      if (!tipo) return;
      const reg = { data: d, codigo: it.s || it.qid, assunto: it.t || "", enunciado: it.q, marquei: txtAlt(k, a), certo: txtAlt(k, it.c), explicacao: it.e || "", tipo, quiz: it.qid, qn: it.j, modo: play.modo, rev: { base: d, etapa: 0 }, ...motCampo(k) };
      const ant = D.erros.find(x => x.quiz === it.qid && x.qn === it.j && x.rev && x.rev.etapa < 3);
      if (ant) Object.assign(ant, reg, { vezes: (ant.vezes || 1) + 1 }); else D.erros.push({ id: uid(), vezes: 1, ...reg });
    });
    const cb = base(play.qid);
    if (!play.sim && MAT.some(m => String(m.codigo).toUpperCase() === cb) && !D.estudos.some(e => e.id === cb)) D.estudos.push({ id: cb, titulo: nomeMat(cb), data: d, r1: false, r2: false, r3: false });
    delete D.progresso[play.qid];
    play.gravado = true; salva();
  }
  telaResultado();
  const nq = its.filter(x => !x.flash).length, na = its.filter((x, k) => !x.flash && play.ok[k]).length;
  const meta = (play.salvar || play.rv) && nq && na >= Math.ceil(nq * .8);
  if (meta) VISUAL.festa("Meta batida!", na + " de " + nq + " certas");
  missaoConfere(500); mdConfere(1600);
}
function telaResultado() {
  const its = play.items, ok = play.ok, n = ok.filter(Boolean).length, tot = its.length;
  const nch = its.filter((_, k) => play.chute[k]).length, nchOk = its.filter((_, k) => play.chute[k] && ok[k]).length;
  const branco = its.filter((it, k) => !it.flash && play.ans[k] === null).length;
  const refazer = its.map((_, k) => k).filter(k => !its[k].flash && (!ok[k] || play.chute[k]));
  const t = play.elapsed, alvo = tot * play.minq * 60;
  let h = `<div class="card"><div class="qhead"><span>${play.qid === "REV-DIA" ? "" : cod(play.qid)}${esc(play.titulo)}</span><span>Resultado${prova() ? " · modo prova" : ""}</span></div>
  <div class="row" style="align-items:baseline;gap:14px"><div class="big">${n}/${tot}</div><div class="muted">${tot ? Math.round(n / tot * 100) : 0}% de acerto</div></div>${play.nome ? `<div class="box good nmok"><strong>Desafio cumprido!</strong> A história do nome Ganbá está liberada.</div>` : ""}
  <div class="grid" style="margin:14px 0 0">
   <div class="stat"><b>${mm(t)}</b><span>tempo${play.modo !== "revisao" ? " · " + virg((t / 60 / tot).toFixed(1)) + " min/questão" : ""}</span></div>
   <div class="stat"><b>${n - nchOk}</b><span>acertos sem chute</span></div>
   <div class="stat"><b>${nchOk}</b><span>acertos no chute (de ${nch} chute${nch === 1 ? "" : "s"})</span></div>
   <div class="stat"><b>${tot - n - branco}${branco ? " + " + branco : ""}</b><span>erros${branco ? " + em branco" : ""}</span></div></div>
  ${prova() ? `<p>${t > alvo ? `<span style="color:var(--badb);font-weight:700">Acima do tempo-alvo</span> (${mm(alvo)}, ${virg(play.minq)} min por questão).` : `Dentro do tempo-alvo (${mm(alvo)}).`}</p>` : ""}
  ${play.sim ? simResultado(ok) : ""}
  ${play.salvar ? `<p class="muted">${refazer.length || branco ? "Erros, chutes e questões em branco foram para o caderno de erros e voltam 1, 7 e 30 dias depois, nunca depois da sua prova." : "Nenhum erro: nada foi para o caderno."}</p>` : ""}
  ${play.rv ? revFim() : play.modo === "revisao" ? `<p class="muted">${play.rot ? "O que estava no dia e você acertou avança para a próxima revisão. Antes do dia, acertar não muda a data." : "O que você acertou avança para a próxima revisão."} O que errou volta para amanhã.</p>` : ""}
  <div class="row">${refazer.length && play.modo !== "revisao" && !play.nome ? `<button class="btn main" data-act="refazer">Refazer erradas e chutadas (${refazer.length})</button>` : ""}
   ${QUIZ[play.qid] ? `<a class="btn" href="#quiz-${esc(play.qid.toLowerCase())}" data-act="sairlink">Fazer de novo</a>` : ""}${play.sim ? `<a class="btn" href="#materiais-${esc(play.sim.gid)}" data-act="sairlink">Voltar ao concurso</a>` : play.yFicha !== undefined ? `<button class="btn main" data-act="sair">Voltar à ficha</button>` : play.volta ? `<a class="btn main" href="${esc(play.volta[0])}" data-act="sairlink">${esc(play.volta[1])}</a>` : `<a class="btn" href="#quizzes" data-act="sairlink">Voltar aos quizzes</a>`}${play.nome && refazer.length ? `<button class="btn" data-act="refazer">Refazer erradas e chutadas (${refazer.length})</button>` : ""}</div></div>`;
  if (play.modo !== "revisao" || play.rv) {
    h += `<div class="card"><h2>Correção completa</h2>${its.map((it, k) => {
      const a = play.ans[k]; if (it.flash) return "";
      return `<details class="item corr"><summary><span class="pill ${ok[k] ? "ok" : "bad"}">${ok[k] ? "certo" : a === null ? "em branco" : "errado"}</span>${play.chute[k] ? ' <span class="pill ch">chute</span>' : ""} <b>${k + 1}.</b> ${play.sim ? `${cod(it.s || it.qid)}` : ""}${esc(it.q.length > 100 ? it.q.slice(0, 100) + "…" : it.q)}</summary>
      <p style="white-space:pre-line">${esc(it.q)}</p><p class="muted">Marquei: ${esc(txtAlt(k, a))}<br>Certo: ${esc(txtAlt(k, it.c))}</p>${it.e ? `<p>${esc(it.e)}</p>` : ""}${ok[k] ? "" : `${a === null || corrigeNaHora() ? "" : motBox(k)}<div class="row">${lerSec(it.s)}</div>`}</details>`;
    }).join("")}</div>`;
  }
  app.innerHTML = h;
}

/* ---------- por que errei (igual à Central, 30/12) ----------
   Ao errar, a pessoa pode marcar o motivo com um toque (tocar de novo desmarca). É opcional. Fica no erro do caderno: motivo ("nao_sabia", "confundi" ou "pressa") e motivo_em (ISO).
   Num quiz que ainda não terminou, o motivo fica no andamento (mot) e vai para o erro quando ele é gravado.
   Muda só o jeito de refazer (Revanche, revisões e refazer), nunca a data:
     nao_sabia: a questão volta com a dica aberta e o atalho da seção da ficha; confundi: depois da resposta mostra lado a lado o que foi trocado; pressa: a resposta só vale no segundo toque na mesma alternativa.
   Em Erros, "Fazer meus erros" ganha um filtro para cada motivo que tiver erro marcado. A missão da semana pesa o erro pelo motivo. */
const MOT = { nao_sabia: { t: "Não sabia", q: "Não sabia", v: "Ela volta com a dica aberta e o atalho da ficha.", a: "Da outra vez você não sabia. A dica já vem aberta." }, confundi: { t: "Confundi", q: "Confundi", v: "Ela volta mostrando lado a lado o que você trocou.", a: "Da outra vez você confundiu. Compare as alternativas parecidas antes de marcar." }, pressa: { t: "Pressa", q: "Foi pressa", v: "Ela volta pedindo dois toques, para dar tempo de ler.", a: "Da outra vez foi pressa. Leia até o fim: aqui a resposta só vale no segundo toque." } };
const motOp = (v, at) => `<div class="op">${Object.entries(MOT).map(([k, m]) => `<button type="button" ${at(k)} aria-pressed="${v === k}">${m.t}</button>`).join("")}</div>`;
const motBox = i => { const v = (play.mot || [])[i]; return `<div class="mot" role="group" aria-label="Por que errei"><p>Por que errei? <span class="nc" data-motv>${v ? MOT[v].v : "opcional, muda como ela volta"}</span></p>${motOp(v, k => `data-mot="${i}|${k}"`)}</div>`; };
const motCampo = i => play && play.mot && MOT[play.mot[i]] ? { motivo: play.mot[i], motivo_em: new Date().toISOString() } : {};
const semLetra = x => String(x || "").replace(/^[A-E]\)\s*/, "");
/* o motivo marcado antes, para as questões que voltam; lido uma vez, para não mudar enquanto ela está na tela */
function motAntes(i) {
  if (play.modo !== "revisao" && play.modo !== "refazer") return null;
  const it = play.items[i]; if (!it || it.flash) return null; play.ant = play.ant || [];
  if (play.ant[i] === undefined) {
    const k = chaveIt(it), e = (it.erroId && D.erros.find(x => x.id === it.erroId && MOT[x.motivo])) || D.erros.find(x => ativo(x) && MOT[x.motivo] && chaveErro(x) === k);
    play.ant[i] = e ? { m: e.motivo, marquei: e.marquei || "" } : null;
    if (play.ant[i] && play.ant[i].m === "nao_sabia" && it.h && play.ans[i] === null) play.hint = true;
  }
  return play.ant[i];
}
/* grava o motivo nos erros abertos desta questão (a chave é quiz:número, ou o id do erro) */
function gravaMot(k, m, id) {
  const l = D.erros.filter(x => x.id === id || ativo(x) && chaveErro(x) === k); if (!l.length) return false;
  const em = new Date().toISOString();
  for (const x of l) if (m) { x.motivo = m; x.motivo_em = em; } else { delete x.motivo; delete x.motivo_em; }
  salva(); return true;
}
function motClique(b) {
  const ds = b.dataset, c = b.closest(".mot"), pinta = v => { if (!c) return; c.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b && !!v)); const t = c.querySelector("[data-motv]"); if (t) t.textContent = v ? MOT[v].v : "opcional, muda como ela volta"; };
  if (ds.motl) { const [id, m] = ds.motl.split("|"), e = D.erros.find(x => x.id === id); if (!e) return; const v = e.motivo === m ? null : m; gravaMot(chaveErro(e), v, e.id); return pinta(v); }
  if (!play) return; const [si, m] = ds.mot.split("|"), i = +si, it = play.items[i]; if (!it) return;
  const v = (play.mot || [])[i] === m ? null : m; (play.mot = play.mot || [])[i] = v; pinta(v);
  if (play.salvar && !play.gravado) salvaProgresso(); else gravaMot(chaveIt(it), v, it.erroId);
}

/* ---------- revisão rápida dos erros (1, 7 e 30 dias) ---------- */
const revDe = e => e.rev && e.rev.base ? e.rev : { base: e.data || hoje(), etapa: 0 };
const ativo = e => revDe(e).etapa < 3;
const ajustaErro = e => { const r = revDe(e), n = INT[Math.min(r.etapa, 2)]; return ajusta(base(e.codigo), r.base, addD(r.base, n), n); };
const proxRev = e => ajustaErro(e).d; // null: não volta mais antes da prova, ou ela já passou
const vencido = e => { const d = ativo(e) && proxRev(e); return !!d && d <= hoje(); };
function marcaRev(id, acertou) {
  const e = D.erros.find(x => x.id === id); if (!e) return;
  const r = revDe(e); e.feito_em = new Date().toISOString();
  if (r.etapa >= 3 || (acertou && !vencido(e))) return salva(); // antes do dia, acertar não muda a data; errar volta para amanhã
  e.rev = { base: hoje(), etapa: acertou ? r.etapa + 1 : 0 };
  if (e.rev.etapa >= 3) e.concluido = hoje();
  salva();
}
function itemDoErro(e) {
  const q = QUIZ[e.quiz], it = q && Number.isInteger(e.qn) && q.questoes[e.qn];
  return it ? { ...it, j: e.qn, qid: q.id, erroId: e.id } : { flash: true, erro: e, erroId: e.id };
}

/* ---------- cor e ícone por matéria (desenhos em js/visual.js) ---------- */
const visual = c => VISUAL.visual(c, MAT.find(m => m && String(m.codigo).toUpperCase() === base(c)));
const cod = c => { const v = visual(c); return `<span class="code${v ? " f-" + v.f : ""}">${v ? v.svg : ""}${esc(c)}</span>`; };
const icone = (c, p) => { const v = visual(c); return v ? `<span class="ic ${p ? "p " : ""}f-${v.f}" aria-hidden="true">${v.svg}</span>` : ""; };
const matsNo = t => [...new Set((String(t || "").toUpperCase().match(/\b(?:NC|MG|FT)\d+|LS-\d+/g) || []).map(x => LEIS[x] ? LEIS[x][0] : x).filter(x => visual(x)))].slice(0, 4);

/* ---------- raio-x ---------- */
function raioX() {
  const agg = {};
  for (const t of D.tentativas) for (const [s, v] of Object.entries(t.secoes || {})) { const a = agg[s] = agg[s] || { a: 0, t: 0 }; a.a += v.a; a.t += v.t; }
  return Object.entries(agg).map(([s, v]) => ({ s, p: Math.round(v.a / v.t * 100), t: v.t })).sort((a, b) => (a.t < 3) - (b.t < 3) || a.p - b.p || b.t - a.t);
}
/* nome curto da seção (fichas.json); sem cadastro, aparece só o código */
const secNome = x => { const [c, s] = String(x || "").toUpperCase().split("-"), f = FICHAS.find(y => y && y.id === c); return (lista(f && f.secoes).find(y => y.id === s) || {}).t || ""; };
/* linha com cor = código da matéria: a barra ganha a cor da família; abaixo de 60%, o número fica vermelho */
const barras = (rows) => `<div class="bars">${rows.map(r => r.cod ? `<div class="r ${r.nome ? "mm" : r.sec !== undefined ? "sn" : "sc"} f-${visual(r.cod)?.f || "d"}">${r.nome ? icone(r.cod, 1) || "<span></span>" : r.sec !== undefined ? `<div>${cod(r.cod)}${r.sec ? " · " + esc(r.sec) : ""}` : `<span>${cod(r.cod)}</span>`}${r.nome ? `<div><span>${esc(r.nome)}</span>` : ""}<div class="t"><i style="width:${r.p}%"></i></div>${r.nome || r.sec !== undefined ? "</div>" : ""}<b class="${r.p < 60 ? "bx" : ""}">${esc(r.val)}</b></div>` : `<div class="r"><span>${esc(r.rot)}</span><div class="t"><i class="${r.cls || ""}" style="width:${Math.max(0, Math.min(100, r.p))}%"></i></div><b>${esc(r.val)}</b></div>`).join("")}</div>`;

/* ---------- telas ---------- */
function prazosFuturos() { return PRZ.filter(p => p && p.data && diasAte(p.data) >= 0).sort((a, b) => a.data < b.data ? -1 : 1); }
/* o que é da pessoa: os grupos do cronograma dela (concursos marcados, modelo carregado ou dias de prova na data de um concurso).
   Um dia de prova guardado de um plano anterior (hist) é de prova que já passou: conta, para o TAF e o gabarito dela não sumirem.
   Devolve null para quem não tem cronograma, para o que foi montado à mão sem nenhuma prova e para o que já terminou sem nada pela frente: aí o Início mostra tudo. */
/* TAF: só aparece no menu Mais para quem tem no cronograma um concurso com TAF (grupo com um concurso de id terminado em -taf, hoje Marituba)
   ou já registrou treino; a página do concurso com TAF tem o botão Treino do TAF. O endereço #taf continua valendo para todos. */
const temTaf = g => lista(g && g.concursos).some(c => /-taf$/i.test(c));
function gruposDoCrono() {
  const C = D.crono, ds = C ? Object.values(C.dias || {}).filter(d => d && d.data) : [], a = (C && C.auto) || {}, ids = new Set([...lista(a.grupos), a.grupo].filter(x => GRUPOS.some(g => g.id === x)));
  if (!ds.length) return ids;
  for (const g of GRUPOS) if (C.modelo && lista(g.concursos).includes(C.modelo)) ids.add(g.id);
  for (const d of ds.filter(d => d.tipo === "prova")) { const g = !d.meta && GRUPOS.find(x => provaDe(x).data === d.data); if (g) ids.add(g.id); }
  return ids;
}
const mostraTaf = () => D.taf.registros.length > 0 || [...gruposDoCrono()].some(id => temTaf(GRUPOS.find(g => g.id === id)));
function meus() {
  const C = D.crono, h = hoje(), ds = C ? Object.values(C.dias).filter(d => d && d.data) : []; if (!ds.length) return null;
  const a = C.auto || {}, ids = new Set([...lista(a.grupos), a.grupo].filter(x => GRUPOS.some(g => g.id === x))), provas = [], pd = ds.filter(d => d.tipo === "prova");
  for (const g of GRUPOS) if (C.modelo && lista(g.concursos).includes(C.modelo)) ids.add(g.id);
  for (const d of pd) { const g = !d.meta && GRUPOS.find(x => provaDe(x).data === d.data); if (g) ids.add(g.id); }
  if (!ids.size && !pd.length) return null;
  for (const id of ids) { const g = grupoPor(id), cs = CONC.filter(c => lista(g.concursos).includes(c.id)); provas.push(...(cs.length ? cs : [{ id: g.id, nome: g.nome, data: g.data, banca: g.banca || "" }])); }
  for (const d of pd) if (d.meta) provas.push({ id: "meta", art: "a ", nome: "sua meta", ...(C.objetivo ? { art: "", nome: C.objetivo } : {}), data: d.data, banca: ids.size === 1 ? grupoPor([...ids][0]).nome : "" });
    else if (!provas.some(p => p.data === d.data)) provas.push({ id: "prova-" + d.data, nome: plano(d.h1 || "").replace(/^prova:?\s*/i, "").slice(0, 60) || "a sua prova", data: d.data });
  const fut = provas.filter(p => p.data && p.data >= h), prazos = prazosFuturos().filter(p => !p.grupo || ids.has(p.grupo)), fim = ds.map(d => d.data).sort().pop();
  if (!fut.length && fim >= h) fut.push({ id: "fim", art: "o ", nome: "fim do seu plano", data: fim });
  return fut.length || prazos.some(p => p.grupo) ? { provas: fut, prazos } : null;
}
function linhaPrazo(p) {
  const n = diasAte(p.data);
  return `<div class="item"><div class="grow"><strong>${esc(p.titulo)}</strong><div class="muted">${br(p.data)}</div></div><span class="pill ${n <= 7 ? "bad" : "n"}">${n === 0 ? "hoje" : n === 1 ? "amanhã" : "faltam " + n + " dias"}</span></div>`;
}
const V = {};
/* provas com data pela frente (as da pessoa; sem cronograma, todas): trocam sozinhas a cada TROCA ms; as bolinhas escolhem à mão */
const TROCA = 5000; let ci = 0, cT = null;
const provasConta = () => (meus() || { provas: CONC }).provas.filter(c => c.data && diasAte(c.data) >= 0).sort((a, b) => a.data < b.data ? -1 : 1);
function contaHTML() {
  const l = provasConta(); if (!l.length) return "";
  ci = ci % l.length; contaLiga(l.length);
  return `<div class="conta"><div class="cw">${l.map((c, k) => { const n = diasAte(c.data); return `<div class="cs ${k === ci ? "on" : ""}" aria-hidden="${k !== ci}"><b>${n || "Hoje"}</b><span>${n === 0 ? "é dia de" : n === 1 ? "dia para" : "dias para"} ${c.art || ""}<strong>${esc(c.nome)}</strong>, ${br(c.data)}${c.banca && c.banca !== "a definir" ? " · " + esc(c.banca) : ""}</span></div>`; }).join("")}</div>
  ${l.length > 1 ? `<div class="cd" role="group" aria-label="Escolher a prova">${l.map((c, k) => `<button data-hprova="${k}" aria-pressed="${k === ci}" aria-label="${esc(c.nome)}"><i></i></button>`).join("")}</div>` : ""}</div>`;
}
function contaMostra(n) {
  const l = [...document.querySelectorAll(".conta .cs")]; if (!l.length) return; ci = (n + l.length) % l.length;
  l.forEach((x, k) => { x.classList.toggle("on", k === ci); x.setAttribute("aria-hidden", k !== ci); });
  document.querySelectorAll("[data-hprova]").forEach((x, k) => x.setAttribute("aria-pressed", k === ci));
}
function contaLiga(n) {
  clearInterval(cT); if (n < 2 || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  cT = setInterval(() => { if (!document.hidden && !play && view === "inicio") contaMostra(ci + 1); }, TROCA);
}
/* ---------- capa: a canoa ----------
   Quem tem cronograma vê a canoa no rio, com a contagem das provas por cima; quem não tem vê o texugo no trapiche (VISUAL.espera). O caminho é o cronograma da pessoa: do começo dele (ou da última prova)
   até a próxima prova; sem prova, até o último dia. Cada dia feito anda uma parte do que falta (1 sobre os dias que restavam): dia sem Feito não puxa para trás,
   e o último encosta na outra margem. Metade do dia vale meio passo. */
let rioX = null;
/* uma bandeira por prova (ou meta) que está no cronograma da pessoa, na ordem das datas. Aparecem até três por vez, e a que já passou fica verde.
   Dia guardado de um cronograma anterior (hist) só conta se teve Feito. */
function paradas(C) {
  const nome = d => { const g = GRUPOS.find(x => provaDe(x).data === d.data); return String(d.meta ? "Meta" : d.curto || (g && g.curto) || "Prova").slice(0, 12); };
  return Object.values(C.dias).filter(d => d && d.data && d.tipo === "prova").sort((a, b) => a.data < b.data ? -1 : 1).map(d => ({ d: d.data, n: nome(d), meta: !!d.meta }));
}
function rioDe() {
  const C = D.crono; if (!C) return null;
  const c = Object.values(C.dias).filter(d => d && d.data).sort((a, b) => a.data < b.data ? -1 : 1), h = hoje(); if (!c.length || h > c[c.length - 1].data) return null;
  const pr = paradas(C); let i = pr.findIndex(p => p.d >= h); if (i < 0) { i = pr.length; pr.push({ d: c[c.length - 1].data, n: "Fim", fim: true }); } // sem prova pela frente: vai até o último dia do plano
  const p = pr[i], livre = pr.slice(i).every(x => x.meta || x.fim), de = i ? pr[i - 1].d : "", l = c.filter(d => d.data > de && (p.fim ? d.data <= p.d : d.data < p.d) && partesDe(d).length && !(d.hist && !C.feitos[d.data])), n = l.length; if (!n && pr.length < 2) return null;
  let falta = 1, ok = 0;
  l.forEach((d, k) => { const ps = partesDe(d), f = C.feitos[d.data] || {}, q = ps.filter(x => f[x]).length / ps.length; if (q === 1) ok++; falta *= 1 - q / (n - k); });
  const chegou = !p.fim && p.d === h, po = livre ? portosDe(l, chegou || (n > 0 && ok === n)) : null;
  if (po) return { x: po.a, px: po.px, n, ok, p, v: [p], livre, portos: po, feitas: 0, hoje: chegou };
  const x = chegou ? 1 : Math.min(1 - falta, n && ok === n ? 1 : .97), ini = Math.max(0, Math.min(i - 1, pr.length - 3)), v = pr.slice(ini, ini + 3), pl = chegou || p.fim ? null : placaDe(l);
  return { x: (i - ini + x) / v.length, n, ok, p, v, livre, feitas: i - ini, hoje: chegou, placa: pl && { ...pl, k: ((i - ini + pl.y) / v.length).toFixed(4), kf: ((i - ini + 1) / v.length).toFixed(4) } };
}
/* portos: quem não tem prova marcada pela frente ganha uma chegada por matéria, na ordem em que elas terminam no cronograma dela.
   Matéria concluída = todas as partes dela com Feito. Aparecem até dois portos (o último alcançado e o próximo) e, na outra margem, a meta.
   a = posição em número de portos (2,4 = passou de dois e está a 40% do terceiro); px leva isso para a tela, que anda junto quando a janela de portos muda.
   Parte guardada de um plano anterior (hist) sem Feito não conta; matéria que só existe nele vira porto se todas as seções foram lidas. */
function portosDe(l, fim) {
  const C = D.crono, ps = [], m = new Map(), feitas = jaFeito(), so = C.auto && C.auto.secoes || {};
  for (const d of l) for (const k of partesDe(d)) {
    const ok = !!(C.feitos[d.data] || {})[k]; if (d.hist && !ok) continue;
    const it = lista(d["i" + k.slice(1)])[0], c = it ? LEIS[it] ? LEIS[it][0] : base(it) : "", x = { d: d.data, ok, c }; ps.push(x); if (!c) continue;
    const o = m.get(c) || { c, n: nomeF(c), t: 0, ok: 0 }; o.t++; o.ok += ok; o.vivo = o.vivo || !d.hist; o.ate = d.data; m.set(c, o);
  }
  const lida = c => secoesDe(c).filter(s => !lista(so[c]).length || so[c].includes(s.id)).every(s => feitas.has(c + "-" + s.id));
  const v = [...m.values()].filter(o => o.vivo || lida(o.c)).map(o => ({ ...o, feito: o.ok === o.t })).sort((a, b) => b.feito - a.feito || (a.ate < b.ate ? -1 : a.ate > b.ate ? 1 : 0)); if (!v.length) return null;
  const i = v.filter(o => o.feito).length, n = v.length, prontos = new Set(v.slice(0, i).map(o => o.c)), pend = ps.filter(x => !prontos.has(x.c)), alvo = i < n ? pend.filter(x => x.d <= v[i].ate).length : pend.length;
  const a = fim ? n + 1 : i + Math.min(.97, alvo ? pend.filter(x => x.ok).length / alvo : 0), ini = Math.max(0, Math.min(i - 1, n - 2)), q = Math.min(2, n), w = fim ? Math.max(0, n - 2) : ini;
  return { a, i, n, v, ini: w, q, prox: i < n ? v[i] : null, px: y => Math.max(0, Math.min(1, (y - w) / (q + 1))), vis: v.slice(w, w + q) };
}
/* sem prova pela frente, o topo da capa mostra o objetivo da pessoa; quem não escreveu vê "a sua meta" e o convite para dar um nome */
let objEdit = false;
function objForm() {
  return `<div class="objf"><label for="obj_t">Qual é o seu objetivo?</label><div class="ol"><input id="obj_t" type="text" maxlength="50" autocomplete="off" value="${esc(D.crono.objetivo || "")}" placeholder="Escreva do seu jeito"><button type="button" class="btn main" data-obj="salva">Salvar</button></div>
  <div class="oe">${EXOBJ.map(x => `<button type="button" data-obj="ex|${esc(x)}">${esc(x)}</button>`).join("")}</div><button type="button" class="olk" data-obj="sai">Cancelar</button></div>`;
}
function metaHTML(r, c) {
  if (objEdit) return `<div class="conta alvo">${objForm()}</div>`;
  const o = D.crono.objetivo, n = diasAte(c.data), pt = r.portos, x = pt && pt.prox, resta = x ? x.t - x.ok : 0, fim = c.id === "fim";
  return `<div class="conta alvo">${o ? `<div class="ot"><h2 class="${o.length > 22 ? "lg2" : ""}">${esc(o)}</h2><button type="button" class="ob" data-obj="edita" aria-label="Mudar o objetivo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div><p>${n === 0 ? fim ? "O plano termina <strong>hoje</strong>" : "O dia que você marcou é <strong>hoje</strong>" : `${n === 1 ? "Falta" : "Faltam"} <strong>${n} dia${n === 1 ? "" : "s"}</strong>, até ${br(c.data)}`}</p>`
    : `<div class="cw"><div class="cs on"><b>${n || "Hoje"}</b><span>${n === 0 ? "é o dia" : n === 1 ? "dia para" : "dias para"} ${n === 0 ? fim ? "do " : "da " : c.art}<strong>${esc(c.nome)}</strong>, ${br(c.data)}</span></div></div>`}
  ${pt ? `<p>${x ? `Próximo porto: <strong>${esc(x.n)}</strong>, ${resta === 1 ? "falta 1 hora" : "faltam " + resta + " horas"}` : r.ok === r.n ? "Todos os portos visitados" : "Todos os portos visitados. Agora é revisar até a chegada"}</p>` : ""}${o ? "" : `<button type="button" class="olk" data-obj="edita">Escrever o meu objetivo</button>`}</div>`;
}
/* placa da próxima matéria (pedido dele, 27/12: "Juntar os dois", igual à Central): entre a canoa e a próxima bandeira, uma placa com o ícone da matéria que vem pela frente no trecho.
   Matéria = a do item da parte (i1, i2...) ou, no modelo pronto, o primeiro código no texto (MG01, NC02). A próxima é a primeira, pela ordem do último dia dela no trecho, que ainda tem parte sem Feito e termina hoje ou depois. A placa fica onde ela termina no trecho (fração das partes);
   depois de desenhar, placaAjusta a põe pelo menos 50 px à frente da canoa e a esconde se ficar a menos de 46 px da bandeira. Quem não tem prova continua com os portos (portosDe). */
function placaDe(l) {
  const C = D.crono, h = hoje(), ps = [], m = new Map();
  for (const d of l) for (const k of partesDe(d)) {
    const it = lista(d["i" + k.slice(1)])[0] || (String(d[k] || "").match(/\b(?:NC|MG|FT)\d+|LS-\d+/) || [])[0], c = it ? LEIS[it] ? LEIS[it][0] : base(it) : ""; ps.push({ d: d.data, c }); if (!c || !VISUAL.visual(c)) continue;
    const o = m.get(c) || { c, t: 0, ok: 0 }; o.t++; o.ok += (C.feitos[d.data] || {})[k] ? 1 : 0; o.ate = d.data; m.set(c, o);
  }
  const o = [...m.values()].filter(o => o.ok < o.t && o.ate >= h).sort((a, b) => a.ate < b.ate ? -1 : a.ate > b.ate ? 1 : 0)[0]; if (!o || !ps.length) return null;
  return { c: o.c, n: nomeF(o.c), y: ps.filter(z => z.d <= o.ate).length / ps.length };
}
function placaAjusta(x) {
  const rio = document.getElementById("rio"), el = rio && rio.querySelector(".ilha.placa"); if (!el) return;
  const R = rio.clientWidth - 210, k = Math.max(+el.dataset.k, x + 50 / R);
  el.style.setProperty("--k", k.toFixed(4)); el.hidden = R < 60 || (+el.dataset.kf - k) * R < 46; el.nextElementSibling?.classList.contains("sr") && (el.nextElementSibling.hidden = el.hidden);
}
function rioHTML(r) {
  const q = r.v.length, u = r.v[q - 1], dm = d => br(d).slice(0, 5);
  if (rioX === null) ci = Math.max(0, provasConta().findIndex(c => c.data === r.p.d)); // abre na próxima parada do cronograma dela
  const esq = r.hoje ? r.p.meta ? "<b>É hoje!</b>" : q > 1 ? "<b>É hoje!</b>" : "<b>É hoje. Boa prova!</b>" : !r.n ? "Sem dias ainda" : `<b>${r.ok}</b> de ${r.n} dia${r.n === 1 ? "" : "s"}${q > 1 ? "" : " de estudo"}`;
  const meio = r.v.slice(0, -1).map((p, k) => ({ n: p.n, d: dm(p.d), ok: k < r.feitas, some: q === 3 && k === (r.feitas === 0 ? 1 : 0) }));
  const l = provasConta(), minha = r.livre && l.length === 1 && /^(meta|fim)$/.test(l[0].id) ? l[0] : r.livre && D.crono.objetivo && !meus() ? { id: r.p.fim ? "fim" : "meta", data: r.p.d } : null, pt = r.portos;
  if (minha) clearInterval(cT);
  const fg = fogo(), ex = { fogo: fg ? VISUAL.fogo(fg.k) : "", f30: !!fg && !fg.brasa && fg.fase === "dourada" };
  if (pt) return VISUAL.cena(pt.px(rioX ?? r.x), minha ? metaHTML(r, minha) : contaHTML() || `<div class="conta"></div>`, esq, (u.fim ? "Fim do plano " : "Meta ") + dm(u.d), pt.vis.map((o, k) => ({ n: "Porto " + o.n, d: "", ok: o.feito, porto: o.c, prox: o === pt.prox })), ex);
  return VISUAL.cena(rioX ?? r.x, (minha && metaHTML(r, minha)) || contaHTML() || `<div class="conta"></div>`, esq, (u.fim ? q > 1 ? "Fim " : "Fim do plano " : u.meta ? "Meta " : (q > 1 ? esc(u.n) : "Prova") + " ") + dm(u.d), meio, { ...ex, placa: r.placa });
}
function rioAnda(r) {
  if (!r) { rioX = null; return; }
  const el = document.getElementById("rio"), mudou = el && rioX !== null && rioX !== r.x; rioX = r.x;
  if (mudou) requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add("anda"); el.style.setProperty("--x", r.px ? r.px(r.x) : r.x); }));
  placaAjusta(r.px ? r.px(r.x) : r.x);
}
/* ---------- mapa de constância ----------
   Um quadradinho por dia do cronograma da pessoa, uma coluna por semana. Dia que passou sem Feito fica igual ao que ainda vem: o mapa mostra o que foi feito, não o que faltou.
   Nada some: os meses aparecem conforme há dias no cronograma, em telas de meses inteiros (até 9 semanas cada), e as setas levam às outras. Abre na tela de hoje.
   Tocar abre aquele dia em Estudo de hoje. */
let mapaPg = null;
const segDe = id => addD(id, -((parseD(id).getDay() + 6) % 7)), MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function mapaTelas(ids) {
  const out = [], sem = l => Math.round((parseD(segDe(l[l.length - 1])) - parseD(segDe(l[0]))) / 6048e5) + 1;
  for (const m of new Set(ids.map(x => x.slice(0, 7)))) { const l = ids.filter(x => x.startsWith(m)), u = out[out.length - 1]; if (u && sem([...u, ...l]) <= 9) u.push(...l); else out.push(l); }
  return out;
}
function mapaTit(l) {
  const ms = [...new Set(l.map(x => x.slice(0, 7)))], n = ms.map(m => MESES[m.slice(5) - 1]), t = n.length > 2 ? n[0] + " a " + n[n.length - 1] : n.join(" e "), a = l[l.length - 1].slice(0, 4);
  return t[0].toUpperCase() + t.slice(1) + (a === hoje().slice(0, 4) || l.includes(hoje()) ? "" : " de " + a);
}
const VISTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', BAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h12l-3 4.500 3 4.500H6"/></svg>';
function mapaCard() {
  const C = D.crono; if (!C) return "";
  const tudo = Object.values(C.dias).filter(d => d && d.data).sort((a, b) => a.data < b.data ? -1 : 1), h = hoje(); if (!tudo.length) return "";
  const pgs = mapaTelas(tudo.map(d => d.data)), i = pgs.findIndex(p => p[p.length - 1] >= h), pg = Math.min(mapaPg ?? (i < 0 ? pgs.length - 1 : i), pgs.length - 1), c = tudo.filter(d => pgs[pg].includes(d.data));
  const seg = segDe, i0 = seg(c[0].data), col = id => Math.round((parseD(seg(id)) - parseD(i0)) / 6048e5), n = col(c[c.length - 1].data) + 1, MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const est = d => { const p = partesDe(d); if (d.tipo === "prova") return "pv"; if (!p.length) return "fo"; const f = C.feitos[d.data] || {}, q = p.filter(k => f[k]).length; return q === p.length ? "ok" : q ? "me" : ""; }, NOM = { pv: "prova", fo: "folga", ok: "dia completo", me: "feito em parte", "": "a fazer" };
  let ok = 0, me = 0, mA = ""; const tem = new Set();
  for (const d of tudo) { const e = est(d); tem.add(e); ok += e === "ok"; me += e === "me"; }
  const cel = c.map(d => { const e = est(d); return `<button type="button" class="${e} ${d.data === h ? "hj" : ""} ${d.data === diaSel ? "se" : ""}" style="grid-area:${(parseD(d.data).getDay() + 6) % 7 + 2}/${col(d.data) + 2}" data-dia="${esc(d.data)}" data-sobe="1" aria-label="${DIAS[parseD(d.data).getDay()]}, ${br(d.data).slice(0, 5)}: ${e === "" && d.data < h ? "sem marcação" : d.meta ? "meta" : NOM[e]}">${e === "ok" ? VISTO : e === "pv" ? BAND : ""}</button>`; }).join("");
  const mes = Array.from({ length: n }, (_, i) => { const m = MES[parseD(i ? addD(i0, i * 7) : c[0].data).getMonth()], v = m !== mA; mA = m; return v ? `<span class="ms" style="grid-area:1/${i + 2}">${m}</span>` : ""; }).join("");
  return `<div class="card"><h2>Mapa de constância</h2><p class="muted" style="margin:0">${ok || me ? [ok ? `<b style="color:var(--ink)">${ok} dia${ok === 1 ? "" : "s"} completo${ok === 1 ? "" : "s"}</b>` : "", me ? `${me}${ok ? "" : me === 1 ? " dia" : " dias"} em parte` : ""].filter(Boolean).join(" e ") : "O mapa vai se enchendo conforme você marca Feito"}. Toque em um dia para abrir.</p>
  <div class="mset"><button type="button" class="btn" data-mapa="${pg - 1}" aria-label="Meses anteriores" ${pg ? "" : "disabled"}>‹</button><b aria-live="polite">${mapaTit(pgs[pg])}</b><button type="button" class="btn" data-mapa="${pg + 1}" aria-label="Próximos meses" ${pg < pgs.length - 1 ? "" : "disabled"}>›</button></div>
  <div class="mcw"><div class="mc" style="--n:${n}"><span class="dn" style="grid-area:1/1"></span>${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((x, i) => `<span class="dn" style="grid-area:${i + 2}/1">${x}</span>`).join("")}${mes}${cel}</div></div>
  <div class="lg"><span><i class="ok">${VISTO}</i>dia completo</span><span><i class="me"></i>em parte</span>${tem.has("fo") ? `<span><i class="fo"></i>folga</span>` : ""}${tem.has("pv") ? `<span><i class="pv">${BAND}</i>${tudo.some(d => d.meta) ? tudo.some(d => d.tipo === "prova" && !d.meta) ? "prova ou meta" : "meta" : "prova"}</span>` : ""}</div></div>`;
}
/* só para quem ainda não terminou nenhum quiz: os três primeiros passos, logo abaixo da capa */
const PASSOS = [
  ["Escolha o concurso", "Em Materiais, cada concurso mostra as matérias que caem nele.", "#materiais", "Escolher"],
  ["Leia a ficha", "É o botão dourado, Ler a ficha, em cada matéria. Sem concurso definido? Comece pelas matérias comuns.", "#materiais-comuns", "Ver fichas"],
  ["Faça o quiz", "É o botão Quiz, logo abaixo dela. O que você errar fica guardado para revisar.", "#quizzes", "Ver quizzes"]
];
function comecarHTML() {
  if (D.tentativas.length) return "";
  return `<div class="card" id="comecar"><h2>Como começar</h2><ol class="passos">${PASSOS.map(([t, x, h, b], k) => `<li><i aria-hidden="true">${k + 1}</i><div class="grow"><strong>${t}</strong><div class="muted">${x}</div></div><a class="btn ${k ? "" : "main "}sm" href="${h}">${b}</a></li>`).join("")}</ol>
  <p class="muted">Tudo o que você fizer fica salvo só neste aparelho. Ninguém mais vê.</p></div>`;
}
V.inicio = () => {
  missaoGarante(); const rio = rioDe();
  const tq = D.tentativas.reduce((a, t) => a + (t.total || 0), 0), ta = D.tentativas.reduce((a, t) => a + (t.acertos || 0), 0);
  const venc = D.erros.filter(vencido), rx = raioX(), eu = meus(), pz = eu ? eu.prazos : prazosFuturos();
  const porMat = {}, soma = (k, a, t) => { const o = porMat[k] = porMat[k] || { a: 0, t: 0 }; o.a += a || 0; o.t += t || 0; };
  for (const t of D.tentativas) { const k = base(t.quiz); if (t.secoes && !MAT.some(m => mid(m) === k)) for (const [s, v] of Object.entries(t.secoes)) soma(base(s), v.a, v.t); else soma(k, t.acertos, t.total); }
  const mats = Object.entries(porMat).filter(([, v]) => v.t);
  app.innerHTML = `${rio ? rioHTML(rio) : ttRioPos() || VISUAL.espera("Quizzes, revisões e caderno de erros para concursos", "Crie seu cronograma e comece a remar")}${montarTopo()}${comecarHTML()}${animoLinha()}${rio ? "" : contaHTML()}${estudoCard()}${finalCard()}${relBotao()}${missaoCard()}${pertoLinha()}${revisoesCard()}${semStorage ? `<div class="aviso">Este navegador não está deixando salvar dados (modo anônimo?). Seu progresso vai se perder ao fechar.</div>` : ""}
  ${FALHAS.length ? `<div class="aviso">Não consegui carregar: ${FALHAS.map(esc).join("; ")}.</div>` : ""}
  <div class="card"><h2>Revanche <span class="nc">revisão rápida dos erros</span></h2>${venc.length ? `<p>${plural(venc.length, "erro", "erros")} para refazer hoje.</p>${revBtn('data-act="revisar"', "Começar a revanche", venc.length > 40 ? "Os 40 primeiros de hoje" : "Hoje você vence " + plural(venc.length, "erro", "erros"))}` : D.erros.filter(ativo).length ? `<p class="muted">Nada para hoje. Cada erro volta 1, 7 e 30 dias depois, e nunca depois da sua prova: acertou, passa para o próximo intervalo; errou, volta para 1 dia.</p>${revBtn('href="#erros"', "Refazer meus erros", "Treinar antes do dia não muda a data")}` : `<p>Aqui você refaz o que errar nos quizzes, até acertar. Ainda não tem nenhum erro.</p>${revBtn('href="#quizzes"', "Fazer um quiz", "Seus erros viram sua revanche")}`}</div>
  ${pz.length || eu ? `<details class="card rec" data-rec="pz" ${recAberto("pz") ? "open" : ""}><summary><span class="grow"><h2>Prazos e provas</h2><span class="muted">${pz.length ? esc(pz[0].titulo) + ", " + (diasAte(pz[0].data) === 0 ? "hoje" : diasAte(pz[0].data) === 1 ? "amanhã" : "em " + diasAte(pz[0].data) + " dias") : "Nenhum prazo no seu cronograma por enquanto."}</span></span><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>${pz.slice(0, 4).map(linhaPrazo).join("")}${pz.length > 4 ? `<details class="mais"><summary class="btn sm">Ver todos</summary>${pz.slice(4).map(linhaPrazo).join("")}</details>` : ""}${eu ? `<div class="row"><a class="btn sm" href="#prazos">Prazos de todos os concursos</a></div>` : ""}</details>` : ""}`;
  rioAnda(rio); respawnConfere(); ttBandeira(rio);
};
/* ---------- desempenho (igual à Central, 27/12): números, mapa de constância, acerto por matéria e raio-x. Desde 31/12 é a parte de baixo da aba Meu Texugo (desHTML devolve o texto) ---------- */
const desHTML = () => {
  const tq = D.tentativas.reduce((a, t) => a + (t.total || 0), 0), ta = D.tentativas.reduce((a, t) => a + (t.acertos || 0), 0);
  const venc = D.erros.filter(vencido), rx = raioX(), eu = meus(), pz = eu ? eu.prazos : prazosFuturos();
  const porMat = {}, soma = (k, a, t) => { const o = porMat[k] = porMat[k] || { a: 0, t: 0 }; o.a += a || 0; o.t += t || 0; };
  for (const t of D.tentativas) { const k = base(t.quiz); if (t.secoes && !MAT.some(m => mid(m) === k)) for (const [s, v] of Object.entries(t.secoes)) soma(base(s), v.a, v.t); else soma(k, t.acertos, t.total); }
  const mats = Object.entries(porMat).filter(([, v]) => v.t);
  return `${fichaPers()}${estimaLinha()}${mapaCard()}
  <div class="grid">
   <div class="stat"><b>${tq ? Math.round(ta / tq * 100) + "%" : "-"}</b><span>acerto geral</span></div>
   <div class="stat"><b>${new Set(D.tentativas.map(t => t.lote || t.id)).size}</b><span>quizzes feitos</span></div>
   <div class="stat"><b>${venc.length}</b><span>erros para revisar hoje</span></div>
   <div class="stat"><b>${D.tentativas.reduce((a, t) => a + (t.acertosNoChute || 0), 0)}</b><span>acertos no chute</span></div></div>
  ${mats.length ? `<div class="card"><h2>Acerto por matéria</h2>${barras(mats.map(([k, v]) => { const p = Math.round(v.a / v.t * 100); return { cod: k, nome: nomeMat(k) === k ? k : nomeMat(k) + " · " + k, p, val: p + "%" }; }))}</div>` : ""}
  ${arvoreCard()}`;
};
/* ---------- ficha de personagem (igual à Central, 30/12; dados deste aparelho) ----------
   Seis atributos de 0 a 100, só lendo dados. v null = poucos dados: a tela diz isso, em vez de mostrar uma nota falsa.
   Precisão: certas / respondidas, em todos os quizzes e treinos (tentativas). Pede 10 respostas.
   Resistência: dias do cronograma cumpridos / dias que já chegaram (metade feita vale meio). Folga e prova ficam fora, e hoje só entra depois de um Feito. Pede 3 dias.
   Memória: matérias sem revisão vencida / matérias em Revisões. Pede 2.
   Superação: erros que a pessoa já acertou ao refazer (passaram da primeira etapa) / erros do caderno. Pede 5.
   Instinto: certas sem marcar chute / certas. Pede 10 certas.
   Sabedoria: fichas estudadas / assuntos do edital da próxima prova do cronograma dela, contando o que ainda não tem ficha (progressoDe e faltaDe).
   No meio, o texugo de corpo inteiro (os níveis por matéria ainda não estão no site). */
let atSel = null, skSel = null;
/* a próxima prova do cronograma da pessoa, de um concurso com fichas (null para quem não tem) */
function proxG() {
  const C = D.crono; if (!C) return null; const a = C.auto || {}, ids = new Set([...lista(a.grupos), a.grupo]), pd = Object.values(C.dias).filter(d => d && d.tipo === "prova" && !d.meta).map(d => d.data), h = hoje();
  return GRUPOS.map(g => ({ g, p: provaG(g) })).filter(({ g, p }) => p && p.data > h && !/desist/i.test(provaDe(g).status || "") && (ids.has(g.id) || C.modelo && lista(g.concursos).includes(C.modelo) || pd.includes(p.data)) && fichasDe(g).length).sort((x, y) => x.p.data < y.p.data ? -1 : 1).map(x => x.g)[0] || null;
}
function atributos() {
  const so = f => D.tentativas.reduce((a, t) => a + (f(t) || 0), 0), tq = so(t => t.total), ta = so(t => t.acertos), ch = so(t => t.acertosNoChute), h = hoje(), pc = (a, b) => Math.round(a / b * 100);
  let dv = 0, df = 0; if (D.crono) for (const d of Object.values(D.crono.dias)) { if (!d || !d.data || d.data > h) continue; const p = partesDe(d), f = D.crono.feitos[d.data] || {}, q = p.filter(k => f[k]).length; if (!p.length || d.data === h && !q) continue; dv++; df += q / p.length; }
  const er = D.erros.filter(e => e.tipo !== "acerto no chute"), ja = er.filter(e => revDe(e).etapa > 0).length, es = D.estudos, em = es.filter(e => !vence(e)).length, g = proxG(), pr = g && progressoDe(g), nt = pr ? pr.n + faltaDe(g).length : 0;
  return [
    { n: "Precisão", v: tq >= 10 ? pc(ta, tq) : null, r: tq ? `${ta} certas em ${tq} questões.` : "Nenhuma questão respondida ainda.", s: "Releia a explicação de cada erro e treine as seções apagadas da árvore, logo abaixo." },
    { n: "Resistência", v: dv >= 3 ? pc(df, dv) : null, r: dv ? `${num(df)} de ${plural(dv, "dia", "dias")} de estudo do cronograma. Folga não conta.` : D.crono ? "O cronograma ainda está começando." : "Você ainda não tem cronograma. Crie o seu no Início.", s: "Marque Feito no estudo do dia. Meio dia já soma." },
    { n: "Memória", v: es.length >= 2 ? pc(em, es.length) : null, r: es.length ? `${em} de ${plural(es.length, "matéria", "matérias")} com a revisão em dia.` : "Nenhuma matéria em revisão ainda.", s: "Faça a revisão do dia, no Início. São uns 10 minutos." },
    { n: "Superação", v: er.length >= 5 ? pc(ja, er.length) : null, r: er.length ? `${ja} de ${plural(er.length, "erro", "erros")} que você já acertou ao refazer.` : "Nenhum erro no caderno.", s: "Faça a Revanche, no Início." },
    { n: "Instinto", v: ta >= 10 ? pc(ta - ch, ta) : null, r: ta ? `${ta - ch} de ${plural(ta, "acerto", "acertos")} sem chute.` : "Nenhum acerto ainda.", s: "Quando chutar e acertar, leia a explicação: na próxima vez, você responde com certeza." },
    { n: "Sabedoria", v: nt ? pc(pr.ok, nt) : null, r: nt ? `${pr.ok} de ${plural(nt, "assunto", "assuntos")} do edital de ${esc(g.curto || g.nome)}.` : "Nenhuma prova no seu cronograma.", s: nt ? "Termine a leitura da ficha do dia e o quiz dela." : "Crie um cronograma com a sua prova, no Início." }];
}
/* Revanche com botão dourado (revBtn) e Desempenho travado para quem nunca terminou um quiz (cadeado, LKI) */
const ESPADAS = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6M8 16l-4 4M5 21l-2-2"/></svg>`;
const revBtn = (at, t, s) => at.startsWith("href") ? `<a class="rvx" ${at}>${ESPADAS}<span><b>${t}</b><small>${s}</small></span></a>` : `<button type="button" class="rvx" ${at}>${ESPADAS}<span><b>${t}</b><small>${s}</small></span></button>`;
const LKI = `<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
const cadeado = (X, y, an) => `<g class="lk" transform="translate(${(+X - (an === "middle" ? 8 : an === "end" ? 16 : 0)).toFixed(1)} ${y}) scale(.67)"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></g>`;
function fichaPers() {
  const at = atributos(), P = (i, d) => { const a = (i * 60 - 90) * Math.PI / 180; return [160 + d * Math.cos(a), 150 + d * Math.sin(a)].map(x => x.toFixed(1)); }, hex = f => at.map((x, i) => P(i, f(x)).join()).join(" "), R_ = v => 46 + .5 * (v || 0), x = at[atSel], nv = !D.tentativas.length, rs = resumo(), su = rs.sup.ok, so = rs.sob.ok, nm = Math.max(1, ...Object.values(rs.niv));
  return `<div class="card fp"><h2>Ficha de personagem</h2><p class="muted" style="margin:2px 0 0">${nv ? "Faça 1 quiz para destravar seus atributos." : so ? "Título roxo: Teimoso Soberano" : su ? "Título dourado: Teimoso Supremo" : "Seu maior nível: " + NIV[nm].n}</p>
  <svg class="fpr" viewBox="-40 0 400 306" role="img" aria-label="${at.map(a => a.n + ": " + (a.v === null ? "poucos dados" : a.v)).join(", ")}"><circle class="luz" cx="160" cy="150" r="70"/>${[96, 71].map(d => `<polygon class="g" points="${hex(() => d)}"/>`).join("")}${at.map((a, i) => `<path class="g" d="M${P(i, 46)}L${P(i, 96)}"/>`).join("")}<polygon class="v" points="${hex(a => R_(a.v))}"/>${so ? SOBERANO().replace("<svg ", '<svg x="102" y="64" width="116" height="156" ') : su ? SUPREMO.replace("<svg ", '<svg x="92" y="72" width="116" height="132" ') : evo(nm).replace("-8 0 316 376", ["-8 0 316 376", "48 130 204 243", "40 112 220 262", "24 74 252 300"][nm] || "-8 0 316 376").replace("<svg ", '<svg x="114" y="94" width="92" height="109" ')}${at.map((a, i) => { const [X, Y] = P(i, 108), an = i % 3 ? i < 3 ? "start" : "end" : "middle", y = +Y + (i === 0 ? -22 : i === 3 ? 14 : -4); return `<text x="${X}" y="${y}" text-anchor="${an}">${a.n}</text>${nv ? cadeado(X, y + 6, an) : `<text class="n" x="${X}" y="${y + 20}" text-anchor="${an}">${a.v === null ? "?" : a.v}</text>`}`; }).join("")}</svg>
  <div class="ats">${at.map((a, i) => nv ? `<button type="button" class="trav" disabled><span>${a.n}</span><small>${LKI}travado</small></button>` : `<button type="button" data-at="${i}" aria-pressed="${atSel === i}"><span>${a.n}</span>${a.v === null ? `<small>poucos<br>dados</small><b class="q">?</b>` : `<b>${a.v}</b>`}</button>`).join("")}</div>
  <div aria-live="polite">${x ? `<div class="atd"><strong>${x.n}</strong><p>${x.r}${x.v === null ? " Ainda é pouco para dar nota." : ""}</p><p><b>Para subir:</b> ${x.s}</p></div>` : nv ? `<a class="rvx fpq" href="#quizzes"><span><b>Fazer meu primeiro quiz</b></span></a>` : `<p class="muted" style="margin:10px 0 0">Toque num atributo para ver o número e como subir.</p>`}</div></div>`;
}
/* linha do Poder para a prova no Início: só para quem tem no cronograma uma prova com número de alternativas; abre a página do concurso, no cartão do poder */
function estimaLinha() {
  const g = proxG(), x = g && estima(g); if (!x) return "";
  const p = pwPoder(x), d = mdHoje(g, x), t = `Poder para a prova: ${PWLV[pwNv(p)].n}`, s_ = d ? (d.ganho ? "Missão do dia cumprida" : "Missão do dia: " + esc(pwCurto(nomeMat(d.c)))) : esc(g.curto || g.nome);
  return `<button type="button" class="prox perto" data-est="${esc(g.id)}"><span class="med eic pwe" aria-hidden="true">${PWRAIO}</span><span><b>${t}</b><span class="nc">${s_}</span></span><i aria-hidden="true">›</i></button>`;
}
/* ---------- árvore de habilidades (igual à Central, 30/12; no lugar do raio-x) ----------
   Um ramo por matéria da próxima prova do cronograma, só com as seções que caem nela, mais as matérias de fora que já têm resposta. Sem cronograma, as matérias que já têm resposta. Dados: raioX().
   Acesa (dourada) = 80% ou mais em pelo menos 3 respostas. Em treino = já respondeu, mas ainda não chegou lá; a cor enche conforme o acerto. Apagada = nenhuma resposta. */
function arvoreCard() {
  const rx = new Map(raioX().map(x => [x.s, x])), g = proxG(), cai = g ? filtroSec(g) : () => true, ids = g ? fichasDe(g).map(f => mid(f.m)) : [], fic = c => FICHAS.find(y => y && y.id === c && lista(y.secoes).length);
  for (const s of rx.keys()) if (fic(base(s)) && !ids.includes(base(s))) ids.push(base(s));
  const l = ids.filter(fic).map(c => { const de = !!g && fichasDe(g).some(f => mid(f.m) === c), ss = fic(c).secoes.map((x, i) => ({ s: c + "-" + x.id, k: i + 1, n: x.t })).filter(x => !de || cai(x.s)).map(x => { const v = rx.get(x.s); return { ...x, v, e: !v ? "" : v.t >= 3 && v.p >= 80 ? "d" : "a" }; }); return { c, ss, d: ss.filter(x => x.e === "d").length, u: ss.some(x => x.v) }; }).filter(x => x.ss.length);
  if (!l.length) return `<div class="card" id="arvore"><h2>Árvore de habilidades</h2><p class="muted" style="margin:0">Faça um quiz para acender as primeiras seções.</p></div>`;
  const ramo = x => {
    const q = x.ss.find(y => y.s === skSel), qz = q && LISTA.filter(z => base(z.id) === x.c && (!z.desde || z.desde <= hoje())).map(z => z.id).sort()[0];
    return `<div class="sk f-${visual(x.c)?.f || "d"}"><div class="skt">${icone(x.c, 1)}<strong>${esc(nomeMat(x.c))}</strong><span class="muted">${x.d} de ${x.ss.length}</span></div><div class="skn">${x.ss.map(y => `<span class="${y.e}"><button type="button" data-sk="${y.s}" aria-pressed="${y.s === skSel}" style="--p:${y.v ? y.v.p : 0}%" aria-label="Seção ${y.k}, ${esc(y.n)}: ${y.e === "d" ? "acesa" : y.e ? "em treino" : "apagada"}">${y.k}</button></span>`).join("")}</div>${q ? `<div class="skd" aria-live="polite"><strong>${q.k}. ${esc(q.n)}</strong><p>${q.v ? `${q.v.p}% de acerto em ${q.v.t} resposta${q.v.t === 1 ? "" : "s"}. ${q.e === "d" ? "Você domina esta." : q.v.t < 3 ? "Acende com 80% em pelo menos 3 respostas." : "Acende quando chegar a 80%."}` : "Você ainda não treinou esta. Acende com 80% em pelo menos 3 respostas."}</p><div class="row">${arqFicha(matPor(x.c)) ? `<a class="btn main" href="${linkFicha(x.c, q.s.split("-")[1])}">Ler na ficha</a>` : ""}${qz ? `<a class="btn" href="#quiz-${esc(qz.toLowerCase())}">Fazer o quiz</a>` : ""}</div></div>` : ""}</div>`;
  };
  const u = l.filter(x => x.u), z = l.filter(x => !x.u), td = l.reduce((a, x) => a + x.d, 0), tt = l.reduce((a, x) => a + x.ss.length, 0);
  return `<div class="card" id="arvore"><h2>Árvore de habilidades</h2><p class="muted" style="margin:0"><b style="color:var(--ink)">${td} de ${tt}</b> seções acesas. Dourada, você domina. Colorida, está em treino. Apagada, é onde treinar.</p>${u.map(ramo).join("")}${z.length ? `<details class="dob" ${abertos.has("skz") || !u.length ? "open" : ""} data-ab="skz"><summary class="muted">${z.length === 1 ? "Matéria ainda sem treino" : `Matérias ainda sem treino (${z.length})`}</summary>${z.map(ramo).join("")}</details>` : ""}</div>`;
}
/* setinha de recolher no Início: o aparelho lembra o que ficou aberto (central-estudos:recolhe) */
const REC = new Set(((() => { try { return localStorage.getItem("central-estudos:recolhe"); } catch (x) { return null; } })() || "").split(",").filter(Boolean)), recAberto = k => REC.has(k);
document.addEventListener("toggle", e => { const k = e.target.dataset?.rec; if (!k || !e.target.isConnected) return; REC[e.target.open ? "add" : "delete"](k); try { REC.size ? localStorage.setItem("central-estudos:recolhe", [...REC].join(",")) : localStorage.removeItem("central-estudos:recolhe"); } catch (x) {} }, true);
/* ---------- humor do texugo no Início (igual à Central, 27/12) ----------
   Desenhos: TXP (partes), TXC (caras), TXS (sinais), texu(). Dia de estudo = qualquer coisa feita neste aparelho: quiz, Feito, revisão, flashcard, erro refeito ou leitura de ficha. Folga do cronograma não conta como parada.
   Nunca cobra: com 2 ou 3 dias parados ele cochila, com 4 ou mais sente saudade, e na volta comemora (Respawn). Só lê os dados; o Respawn já mostrado fica em central-estudos:respawn. */
const TXP={
  olhos:'<circle cx="74" cy="100" r="14.500" fill="#fff"/><circle cx="126" cy="100" r="14.500" fill="#fff"/><circle cx="76" cy="101" r="9.800" fill="#08070A"/><circle cx="124" cy="101" r="9.800" fill="#08070A"/><circle cx="79.500" cy="97" r="3.400" fill="#fff"/><circle cx="127.500" cy="97" r="3.400" fill="#fff"/>',
  boca:'<path d="M82 125c4 18 32 18 36 0-9 4-27 4-36 0z" fill="#7C2A2A" stroke="#F1E6D2" stroke-width="3" stroke-linejoin="round"/><path d="M91 135c4-5 14-5 18 0-4 4-14 4-18 0z" fill="#F08A7C"/>',
  riso:'<path d="M84 128c8 8 24 8 32 0" fill="none" stroke="#F1E6D2" stroke-width="4" stroke-linecap="round"/>',
  nariz:'<path d="M88 110c4-5 20-5 24 0 2 6-6 11-12 11s-14-5-12-11z" fill="#050406"/><path d="M94 110q4-2 8-1" stroke="#9A96A6" stroke-width="2.500" stroke-linecap="round" fill="none"/>',
  cora:'<ellipse cx="56" cy="119" rx="8" ry="5" fill="#E07A6A" opacity=".55"/><ellipse cx="144" cy="119" rx="8" ry="5" fill="#E07A6A" opacity=".55"/>',
  chapeu:'<g transform="translate(0 -17)"><path d="M22 72C54 60 84 16 100 4C116 16 146 60 178 72C168 80 158 75 148 80C138 84 128 78 118 82C108 86 96 80 84 83C72 85 62 78 50 81C40 82 30 79 22 72z" fill="#F6BE4B"/><path d="M62 46C84 58 116 58 138 46L150 58C124 72 76 72 50 58z" fill="#D9482B"/><path d="M140 52c12-6 24-2 32 8-12 4-24 2-32-4z" fill="#A8321A"/><path d="M142 55c10 6 14 14 14 26-11-4-17-12-18-22z" fill="#C23C1F"/><circle cx="141" cy="54" r="8" fill="#D9482B"/></g>',
  faixa:(a,b)=>`<path d="M154 74c14-8 28-4 36 7-13 5-26 4-36-2z" fill="${b}"/><path d="M155 78c11 5 17 15 17 28-13-4-20-13-21-24z" fill="${b}"/><path d="M41 82C58 62 142 62 159 82L157 92C140 74 60 74 43 92z" fill="${a}"/><circle cx="154" cy="78" r="8" fill="${a}"/>`,
  oculos:'<g fill="none" stroke="#F2F6FB" stroke-width="4.500"><circle cx="74" cy="100" r="20"/><circle cx="126" cy="100" r="20"/><path d="M94 98q6-5 12 0M54 97l-12-4M146 97l12-4" stroke-linecap="round"/></g>',
  barba:'<path d="M66 128c-2 30 18 54 34 62 16-8 36-32 34-62-10 14-20 6-34 6s-24 8-34-6z" fill="#F2F6FB"/><path d="M84 148c2 12 8 22 16 30M116 148c-2 12-8 22-16 30" fill="none" stroke="#C7D0DB" stroke-width="3" stroke-linecap="round"/>',
  capa:'<path d="M56 134C28 152 14 204 8 250H192C186 204 172 152 144 134z" fill="#7A3796"/><path d="M56 134C28 152 14 204 8 250M192 250C186 204 172 152 144 134" fill="none" stroke="#FFC94D" stroke-width="5" stroke-linecap="round"/>',
  corpo:'<path d="M74 156C42 172 34 214 44 246h112c10-32 2-74-30-90z" fill="#C7D0DB"/><path d="M76 216v30M124 216v30" stroke="#1B1A20" stroke-width="38" stroke-linecap="round"/><path d="M58 254h32M110 254h32" stroke="#34323B" stroke-width="17" stroke-linecap="round"/><path d="M61 256v5M71 257v5M81 257v5M119 257v5M129 257v5M139 256v5" stroke="#E9DDC4" stroke-width="4.500" stroke-linecap="round"/><path d="M100 138c34 0 48 30 48 62 0 28-18 42-48 42s-48-14-48-42c0-32 14-62 48-62z" fill="#1B1A20"/><path d="M100 166c17 0 25 16 25 34s-9 28-25 28-25-10-25-28 8-34 25-34z" fill="#34323B"/><path d="M60 162c-16 14-22 32-18 50M140 162c16 14 22 32 18 50" fill="none" stroke="#45414F" stroke-width="27" stroke-linecap="round"/><path d="M34 221v7M43 223v7M52 221v7M148 221v7M157 223v7M166 221v7" stroke="#E9DDC4" stroke-width="5" stroke-linecap="round"/>',
  cabeca:'<circle cx="42" cy="82" r="13" fill="#C7D0DB"/><circle cx="158" cy="82" r="13" fill="#C7D0DB"/><circle cx="43" cy="84" r="7" fill="#1B1A20"/><circle cx="157" cy="84" r="7" fill="#1B1A20"/><path d="M100 46c40 0 60 24 60 52 0 32-26 54-60 54s-60-22-60-54c0-28 20-52 60-52z" fill="#1B1A20"/><path d="M41 90c2-30 26-46 59-46s57 16 59 46c-14-14-34-20-59-20s-45 6-59 20z" fill="#C7D0DB"/><path d="M42 90c14-14 34-20 58-20s44 6 58 20" fill="none" stroke="#F7F9FC" stroke-width="8" stroke-linecap="round"/><ellipse cx="100" cy="124" rx="33" ry="23" fill="#4A4655"/>'
};
const TXC={
  feliz:TXP.olhos+TXP.boca,
  firme:TXP.olhos+TXP.riso+'<path d="M58 84l30 6M142 84l-30 6" stroke="#1B1A20" stroke-width="8" stroke-linecap="round"/>',
  sono:'<path d="M61 101c6 8 20 8 26 0M113 101c6 8 20 8 26 0" fill="none" stroke="#E6ECF3" stroke-width="5" stroke-linecap="round"/><ellipse cx="100" cy="131" rx="6" ry="4.500" fill="#7C2A2A"/>',
  saudade:'<circle cx="74" cy="100" r="15.500" fill="#fff"/><circle cx="126" cy="100" r="15.500" fill="#fff"/><circle cx="75" cy="97" r="11.500" fill="#08070A"/><circle cx="125" cy="97" r="11.500" fill="#08070A"/><circle cx="79" cy="92" r="4.200" fill="#fff"/><circle cx="129" cy="92" r="4.200" fill="#fff"/><circle cx="71" cy="102" r="2.200" fill="#fff"/><circle cx="121" cy="102" r="2.200" fill="#fff"/>'+TXP.riso,
  festa:'<path d="M60 104c5-12 23-12 28 0M112 104c5-12 23-12 28 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'+TXP.boca
};
const TXS={sono:'<g fill="none" stroke="var(--tz,#8E6AA0)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M166 40h15l-15 17h15"/><path d="M184 10h11l-11 13h11"/></g>',saudade:'<path d="M181 40c-6-9-19-3-15 7 2 5 9 9 15 14 6-5 13-9 15-14 4-10-9-16-15-7z" fill="#E4574B"/>'};
function texu({cara="feliz",usa=["chapeu"],corpo=false,cl=""}={}){
  const t=k=>usa.includes(k),b=t("barba")?TXP.barba:"";
  return`<svg class="txg ${cl}" viewBox="${corpo?"-10 -24 220 290":"14 -22 188 188"}" aria-hidden="true">${t("capa")?TXP.capa:""}${TXP.corpo}${TXP.cabeca}${b}${t("barba")?TXC[cara].replace(TXP.boca,TXP.riso):TXC[cara]}${TXP.nariz}${TXP.cora}${t("oculos")?TXP.oculos:""}${t("ouro")?TXP.faixa("#FFC94D","#E79A32"):t("faixa")?TXP.faixa("#D9482B","#A8321A"):""}${t("chapeu")?TXP.chapeu:""}${TXS[cara]||""}</svg>`;
}
/* texugo vivo (igual à Central, 30/12): pisca, respira e evolui com os dias seguidos; olhos dos 100 dias = A (escolha dele) */
const AURA="M100 262C30 262-34 220-30 140C-28 112-40 90-46 58C-26 76-16 84-8 88C-12 50 0 20-8-16C16 6 26 22 34 38C44 4 66-20 72-64C88-38 100-26 104-4C116-28 122-40 130-60C136-20 158 4 166 38C176 20 190 6 210-14C202 22 214 52 208 88C218 82 230 74 246 56C240 90 228 112 230 140C234 220 170 262 100 262Z";
/* ---------- texugo vivo do Início: pisca, respira e evolui com os dias seguidos ----------
   Estágios (mesmos marcos do foguinho, mais o dos 100): 1 pisca e respira; 3 olhos brilhando; 7 bochechas coradas e estrelinhas;
   15 luz suave atrás; 30 faíscas douradas subindo; 100 aura dourada, olhos dourados e raios. Os itens acumulam.
   Sono e saudade não evoluem (a sequência parou). Com menos movimento no aparelho, fica parado, mas com os itens do estágio. */
const VIVO_M=[[100,6],[30,5],[15,4],[7,3],[3,2],[1,1]];
const vivoEst=n=>(VIVO_M.find(x=>n>=x[0])||[0,1])[1];
const ESTRELA=(x,y,r,c="#FFF6D2")=>`<path d="M${x} ${y-r}Q${x+r*.18} ${y-r*.18} ${x+r} ${y}Q${x+r*.18} ${y+r*.18} ${x} ${y+r}Q${x-r*.18} ${y+r*.18} ${x-r} ${y}Q${x-r*.18} ${y-r*.18} ${x} ${y-r}z" fill="${c}"/>`;
function texuVivo({cara="feliz",n=0,cl="",olho100="A"}={}){
  const e=cara==="sono"||cara==="saudade"?1:vivoEst(n),olhosOuro=e>=6&&(cara==="feliz"||cara==="festa"||cara==="firme");
  let atras="",frente="",olhoExtra="";
  if(e>=4)atras+=`<circle class="vhalo" cx="100" cy="90" r="96" fill="url(#vh${e})"/>`;
  if(e>=6)atras+=`<g transform="translate(100 82) scale(.62) translate(-100 -112)"><g class="vau a1"><path d="${AURA}" fill="#F0A02C" opacity=".55"/></g><g class="vau a2"><path d="${AURA}" fill="#FFC94D" opacity=".7" transform="translate(12 20) scale(.88)"/></g><g class="vau a3"><path d="${AURA}" fill="#FFF0B8" opacity=".8" transform="translate(24 40) scale(.76)"/></g></g>`;
  if(e>=2&&cara!=="sono"&&!olhosOuro)olhoExtra+=`<circle cx="70" cy="106" r="3" fill="#fff"/><circle cx="118" cy="106" r="3" fill="#fff"/><g class="vbr"><circle cx="80" cy="96" r="5.200" fill="#fff"/><circle cx="128" cy="96" r="5.200" fill="#fff"/></g><g class="vbr2">${ESTRELA(94,80,7,"#fff")}${ESTRELA(146,80,7,"#fff")}</g>`;
  if(e>=3)frente+=`<ellipse cx="54" cy="120" rx="11" ry="6.5" fill="#F08A7C" opacity=".75"/><ellipse cx="146" cy="120" rx="11" ry="6.5" fill="#F08A7C" opacity=".75"/>`
    +`<g class="vst">${[[30,20,12,0],[186,10,10,-.7],[192,124,11,-1.4],[24,134,9,-2.1]].map(([x,y,r,d])=>`<g style="--d:${d}s"><g stroke="#E79A32" stroke-width="2.200" stroke-linejoin="round">${ESTRELA(x,y,r,"#FFD54F")}</g></g>`).join("")}</g>`;
  if(e>=5)frente+=`<g class="vfa">${[[30,150,4.5],[44,166,3.6],[168,160,3.8],[184,146,4.5],[22,120,3.4],[18,90,3.6],[196,80,3.6],[192,112,3]].map(([x,y,r],i)=>`<ellipse style="--d:${-i*.4}s" cx="${x}" cy="${y}" rx="${r*.7}" ry="${r*1.7}" fill="${i%2?"#FFC94D":"#F0A02C"}" stroke="#FFF6D2" stroke-width="1.200"/>`).join("")}</g>`;
  if(e>=6)frente+=`<g class="vry" fill="none" stroke-linejoin="round" stroke-linecap="round">${["M22 36L40 60L30 65L46 92","M188 30L170 56L180 61L164 88","M18 110L36 100L33 120L50 112","M192 114L174 102L177 122L160 114"].map((d,i)=>`<g style="--d:${[0,-.9,-1.7,-2.3][i]}s"><path d="${d}" stroke="#F0A02C" stroke-width="9" opacity=".75"/><path d="${d}" stroke="#FFFBEB" stroke-width="3.6"/></g>`).join("")}</g>`;
  const OLHO100={
    A:'<g class="vso"><circle cx="74" cy="100" r="19" fill="#FFC94D" opacity=".45"/><circle cx="126" cy="100" r="19" fill="#FFC94D" opacity=".45"/><circle cx="74" cy="100" r="14.500" fill="#fff"/><circle cx="126" cy="100" r="14.500" fill="#fff"/><circle cx="76" cy="101" r="10" fill="#E79A32"/><circle cx="124" cy="101" r="10" fill="#E79A32"/><circle cx="76" cy="101" r="6" fill="#08070A"/><circle cx="124" cy="101" r="6" fill="#08070A"/><circle cx="79.500" cy="97" r="3.600" fill="#fff"/><circle cx="127.500" cy="97" r="3.600" fill="#fff"/><circle cx="71" cy="105" r="2" fill="#FFE9A8"/><circle cx="119" cy="105" r="2" fill="#FFE9A8"/></g>',
    B:'<g class="vso"><circle cx="74" cy="100" r="19" fill="#FFC94D" opacity=".45"/><circle cx="126" cy="100" r="19" fill="#FFC94D" opacity=".45"/><circle cx="74" cy="100" r="14" fill="#FFD977"/><circle cx="126" cy="100" r="14" fill="#FFD977"/><circle cx="74" cy="100" r="7.500" fill="#FFFBEB"/><circle cx="126" cy="100" r="7.500" fill="#FFFBEB"/></g>',
    C:'<g class="vso"><circle cx="74" cy="100" r="18" fill="#FFC94D" opacity=".4"/><circle cx="126" cy="100" r="18" fill="#FFC94D" opacity=".4"/><circle cx="74" cy="100" r="14.500" fill="#fff"/><circle cx="126" cy="100" r="14.500" fill="#fff"/><circle cx="76" cy="101" r="9.800" fill="#08070A"/><circle cx="124" cy="101" r="9.800" fill="#08070A"/>'+ESTRELA(78,99,7.5,"#FFD54F")+ESTRELA(126,99,7.5,"#FFD54F")+'<circle cx="71" cy="106" r="2.200" fill="#fff"/><circle cx="119" cy="106" r="2.200" fill="#fff"/></g>'};
  const oc=olhosOuro?OLHO100[olho100]:"";
  const face=olhosOuro?TXC[cara].replace(TXP.olhos,oc):TXC[cara];
  const pisca=cara==="sono"?"":`<g class="vpal"><ellipse cx="74" cy="100" rx="17.500" ry="17" fill="#1B1A20"/><ellipse cx="126" cy="100" rx="17.500" ry="17" fill="#1B1A20"/><path d="M60 108q14 7 28 0M112 108q14 7 28 0" fill="none" stroke="#9A96A6" stroke-width="3.500" stroke-linecap="round"/></g>`;
  const grad=e>=4?`<defs><radialGradient id="vh${e}"><stop offset="0" stop-color="${e>=6?"#FFE08A":"#FFD54F"}" stop-opacity="${e>=6?".8":".85"}"/><stop offset=".55" stop-color="#FFC94D" stop-opacity=".35"/><stop offset="1" stop-color="#FFC94D" stop-opacity="0"/></radialGradient></defs>`:"";
  return`<svg class="txg vivo v${e} ${cl}" viewBox="14 -22 188 188" aria-hidden="true">${grad}${atras}<g class="vcorpo">${TXP.cabeca}<g class="vrosto">${face}${olhoExtra}${pisca}</g>${TXP.nariz}${TXP.cora}<g class="vcp">${TXP.chapeu}</g>${TXS[cara]||""}</g>${frente}</svg>`;
}
/* frase embaixo da sequência: vale a do último marco alcançado (texto aprovado por ele) */
const SEQ = [[1, "Todo protagonista começa do zero."], [2, "O treino começou."], [3, "Seu poder está subindo."], [5, "Modo treino intenso ativado."], [7, "Uma semana inteira. A banca já sentiu."], [15, "Isso já é nível de chefão."], [30, "Um mês sem parar. Lendário."], [100, "Cem dias seguidos. Aura de aprovado."]];
const VOLTA = 4;
const diaLoc = x => { const d = new Date(x); return isNaN(d) ? null : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function diasEstudo() {
  const s = new Set(), i = x => { const d = x && diaLoc(x); if (d) s.add(d); };
  for (const t of D.tentativas) t.data ? s.add(t.data) : i(t.quando);
  if (D.crono) for (const [d, f] of Object.entries(D.crono.feitos || {})) if (f && Object.values(f).some(v => v === true)) s.add(d);
  for (const e of D.estudos) for (const f of Array.isArray(e.feitas) ? e.feitas : []) if (f && f.d) s.add(f.d);
  for (const m of Object.values(D.flash || {})) for (const r of Object.values(m || {})) i(r && r.em);
  for (const e of D.erros) i(e.feito_em);
  for (const l of Object.values(D.leituras || {})) i(l && l.em);
  return [...s].filter(d => d <= hoje()).sort();
}
const diaDo = d => D.crono && Object.values(D.crono.dias).find(x => x && x.data === d);
function paradoDias(a, b) { let n = Math.round((parseD(b) - parseD(a)) / 864e5); if (D.crono) for (const d of Object.values(D.crono.dias)) if (d && d.tipo === "folga" && d.data > a && d.data < b) n--; return n; }
/* ---------- foguinho: a luz da canoa (igual à Central; aprovado por ele em 30/12) ----------
   Sequência = dias de estudo seguidos (diasEstudo); folga do cronograma não conta como falta (paradoDias). Faltar UM dia não zera: a luz vira brasa e,
   estudando no dia seguinte, a sequência continua de onde estava (o dia que faltou não soma). Faltar dois dias ou mais apaga, e a volta é o Respawn.
   Fases: 1 lamparina, 3 lampião, 7 tocha, 15 fogueira na proa, 30 chama de açaí (rio dourado). Hoje ainda sem estudo: a luz de ontem segue acesa. Desenhos no js/visual.js. */
const FOGO_F = [[30, "dourada"], [15, "fogueira"], [7, "tocha"], [3, "lampiao"], [1, "lamparina"]];
function fogo() {
  const h = hoje(), l = diasEstudo(), u = l.at(-1); if (!u) return null;
  const g = paradoDias(u, h); if (g > 2) return null;
  let n = 1; for (let i = l.length - 1; i > 0 && paradoDias(l[i - 1], l[i]) <= 2; i--) n++;
  const fase = FOGO_F.find(x => n >= x[0])[1]; return { n, fase, k: g === 2 ? "brasa" : fase, brasa: g === 2 };
}
function animo() {
  const h = hoje(), l = diasEstudo(), u = l.at(-1), d = diaDo(h), ps = partesDe(d), f = (D.crono && D.crono.feitos[h]) || {};
  if (d && d.tipo === "prova") return { c: "firme", t: "Hoje é o dia.", s: "Confie no treino e leia com calma." };
  if (!u) return { c: "firme", t: "Bora remar?", s: "Comece por uma parte só." };
  if (u === h) {
    const ant = l.at(-2); if (ant && paradoDias(ant, h) >= VOLTA) return { c: "festa", t: "Você voltou!", s: "Respawn feito. Bora de novo.", volta: true };
    let n = 1; for (let i = l.length - 1; i > 0 && paradoDias(l[i - 1], l[i]) <= 2; i--) n++;
    const fg = fogo(), seq = `<em class="fn">${n} ${n > 1 ? "dias" : "dia"}</em> ` + (n > 1 ? "seguidos evoluindo" : "evoluindo"), mc = SEQ.filter(x => x[0] <= n).at(-1)[1];
    return ps.length && ps.every(k => f[k]) ? { c: "festa", t: "Dia fechado!", s: seq + ". " + mc, n } : { c: "feliz", t: seq + "!", s: mc, n };
  }
  const g = paradoDias(u, h), fg = fogo();
  return g >= VOLTA ? { c: "saudade", t: "Que bom te ver!", s: "Senti saudade. A canoa ficou no mesmo lugar." } : g >= 2 ? { c: "sono", t: "Zzz... opa, oi!", s: fg && fg.brasa ? `A luz virou brasa. Estude hoje e os <em class="fn">${fg.n} dias</em> voltam.` : "Tirei um cochilo na canoa. É só chamar." } : { c: "firme", n: fg && !fg.brasa ? fg.n : 0, t: fg ? `<em class="fn">${fg.n} ${fg.n > 1 ? "dias" : "dia"}</em>${fg.n > 1 ? " seguidos" : ""}. Bora remar hoje?` : "Bora remar hoje?", s: d && d.tipo === "folga" ? "Hoje é folga. Se quiser, aproveite para descansar." : fg && d ? "A luz segue acesa. O estudo de hoje está logo abaixo." : d ? "O estudo de hoje está logo abaixo." : "Uma parte já conta." };
}
/* só aparece para quem já começou (fez algo ou tem cronograma), para não competir com o Como começar */
function animoLinha() { if (!D.tentativas.length && !D.crono) return ""; const a = animo(); return `<div class="ani">${texuVivo({ cara: a.c, n: a.n || 0 })}<p><b>${a.t}</b><span>${a.s}</span></p></div>`; }
function respawnConfere() {
  const h = hoje(); if (play) return; let v = null; try { v = localStorage.getItem("central-estudos:respawn"); } catch (x) { }
  if (v === h || !animo().volta) return; try { localStorage.setItem("central-estudos:respawn", h); } catch (x) { }
  setTimeout(() => VISUAL.festa("Respawn!", "Você voltou. Siga de onde parou", 3200), 400);
}
/* ---------- arco final (igual à Central, 27/12) ----------
   Nos 7 dias antes de cada prova do cronograma da pessoa (grupo com fichas), o Início sugere só mapas, erros e simulado, sem assunto novo. É sugestão: nada fica travado, o cronograma continua mandando e nada é gravado.
   Mapas: os da prova divididos pelos dias até a antevéspera, da matéria mais fraca (estimativa com o que havia antes da reta final) para a mais firme. Revanche: os erros desta prova que vencem hoje (contam como revisão); sem nenhum, leva ao caderno de erros. Véspera: dia leve, sem simulado. */
const FDIAS = 7;
function finalDe(dia) {
  const C = D.crono; if (!C) return null; const a = C.auto || {}, ids = new Set([...lista(a.grupos), a.grupo]), pd = Object.values(C.dias).filter(d => d && d.tipo === "prova" && !d.meta).map(d => d.data);
  return GRUPOS.map(g => ({ g, p: provaG(g) })).filter(({ g, p }) => p && !/desist/i.test(provaDe(g).status || "") && (ids.has(g.id) || C.modelo && lista(g.concursos).includes(C.modelo) || pd.includes(p.data)) && dia <= p.data && dia >= addD(p.data, -FDIAS) && fichasDe(g).length).map(({ g, p }) => ({ g, d: p.data })).sort((x, y) => x.d < y.d ? -1 : 1)[0] || null;
}
function finalMapas(g, falta) {
  const x = estima(g, addD(provaDe(g).data, -FDIAS)), pp = c => x?.l.find(m => m.c === c)?.p ?? .25, v = c => x?.l.find(m => m.c === c)?.v || 0;
  const l = fichasDe(g).map(f => f.m).filter(m => url(m.mapa)).sort((a, b) => pp(mid(a)) - pp(mid(b)) || v(mid(b)) - v(mid(a)) || (mid(a) < mid(b) ? -1 : 1)), ord = new Map(l.map((m, i) => [mid(m), i]));
  const n = FDIAS - 1, k = FDIAS - falta, q = l.length / n; return k >= n ? [] : l.filter(m => Math.floor(ord.get(mid(m)) / q) === k);
}
const finalVenc = g => { const cai = filtroSec(g); return D.erros.filter(e => vencido(e) && cai(String(e.codigo || "").trim().toUpperCase())); };
function finalCard() {
  const h = hoje(), x = finalDe(h); if (!x) return ""; const falta = diasAte(x.d); if (falta < 1) return "";
  const g = x.g, ms = finalMapas(g, falta), ne = finalVenc(g).length, ves = falta === 1, sim = simDe(g) && !ves && planoSim(g).n, pr = sim && D.progresso[simId(g)];
  return `<div class="card final"><h2>Arco final <span class="nc">reta final: ${ves ? "a prova é amanhã" : "faltam " + falta + " dias para " + esc(g.curto || g.nome)}</span></h2>
  <p>${ves ? "Dia leve: uma olhada nos erros, separar documento e dormir cedo." : "Agora rende mais firmar o que você já viu: mapas, erros e simulado."}</p>
  ${ms.length ? `<h3>Mapas de hoje</h3><div class="row">${ms.map(m => `<a class="btn" href="${esc(m.mapa)}" target="_blank" rel="noopener">${esc((FICHAS.find(y => y && y.id === mid(m)) || {}).de ? "Mapa " + FICHAS.find(y => y && y.id === mid(m)).de : nomeMat(mid(m)))}</a>`).join("")}</div>` : ""}
  <div class="row fdu">${ne ? `<button class="btn ${sim ? "" : "main"}" data-final="${esc(g.id)}">Revanche <small>${ne} erro${ne === 1 ? "" : "s"} para rever</small></button>` : `<a class="btn ${sim ? "" : "main"}" href="#erros">Revanche <small>caderno de erros</small></a>`}${sim ? `<button class="btn main" data-sim="${esc(g.id)}|${pr ? "cont" : "novo"}">Treino <small>${pr ? "continuar o simulado" : "simulado sorteado"}</small></button>` : ""}</div>
  <p class="muted" style="margin:10px 0 0">É só uma sugestão. Se quiser abrir um assunto novo, as fichas continuam em <a href="#materiais">Materiais</a>.</p></div>`;
}
/* ---------- missão da semana (igual à Central, 30/12; dados neste aparelho) ----------
   D.missoes: um item por segunda-feira, { id: AAAA-MM-DD, criada (ISO), ini (dia em que começou a contar), alvos: [{t:"secao", s:"NC01-S3", meta, v}, {t:"erros", meta, v}], ganhos: {<posição do alvo>: ISO de quando bateu, tudo: ISO da missão inteira} }.
   É criada sozinha, uma vez por semana, na primeira visita ao Início, e depois os alvos não mudam. Nada daqui mexe em erros, estudos ou tentativas.
   Alvos: as duas seções em que a pessoa mais erra, em matérias diferentes (fraqueza), e refazer erros. Só entra matéria de uma prova do cronograma dela que ainda vem; se a matéria não está em nenhuma prova dela, também vale.
   Prêmio: cada acerto no maior ponto fraco vale 3 pontos, no segundo vale 2, e cada erro refeito vale 1, até a meta. Começando de sexta a domingo, as metas caem pela metade.
   O andamento sai dos dados: acertos da seção nas tentativas desde ini (qualquer quiz conta) e erros refeitos (feito_em) desde ini.
   Treinar monta até 10 questões da seção (primeiro os erros abertos dela) e grava tentativas com quiz "MIS-<matéria>", treino true e alvo. Não é revisão: não muda data nenhuma. */
const semHoje = () => segDe(hoje()), missaoDe = id => lista(D.missoes).find(x => x.id === id), ehSec = x => /^[A-Z]+\d+-S\d+$/.test(x);
const poolSec = s => sorteaveis(base(s)).flat().filter(x => x.s === s), errosSec = s => filaE(D.erros.filter(e => ativo(e) && String(e.codigo || "").toUpperCase() === s)).filter(e => !itemDoErro(e).flash);
function fraqueza() {
  const m = new Map(), h = hoje(), px = Object.values(provasMapa()).flat().map(x => x.d).filter(d => d > h).sort()[0], soma = (s, n) => { if (ehSec(s)) m.set(s, (m.get(s) || 0) + n); }, vistos = new Set();
  for (const e of D.erros) { if (!ativo(e) || e.tipo === "acerto no chute") continue; const k = chaveErro(e); if (vistos.has(k)) continue; vistos.add(k); soma(String(e.codigo || "").toUpperCase(), e.motivo === "nao_sabia" ? 1.5 : e.motivo === "pressa" ? .75 : 1); }
  for (const r of raioX()) if (r.t >= 3) soma(r.s, (100 - r.p) / 20);
  const l = [...m].map(([s, n]) => ({ s, n, c: base(s), q: provasDe(base(s)).filter(x => x.d > h) })).filter(x => x.n >= 1 && (x.q.length || !provasDe(x.c).length)).sort((a, b) => b.n - a.n || (a.s < b.s ? -1 : 1)), pr = l.filter(x => x.q.some(y => y.d === px));
  return [...pr, ...l.filter(x => !pr.includes(x))];
}
function missaoNova() {
  const h = hoje(), meia = (parseD(h).getDay() + 6) % 7 >= 4, al = [];
  for (const x of fraqueza()) { if (al.length === 2) break; if (al.some(a => base(a.s) === x.c)) continue; const n = poolSec(x.s).length + errosSec(x.s).length; if (n < 3) continue; const g = Math.min(10, Math.max(5, n)); al.push({ t: "secao", s: x.s, meta: meia ? Math.ceil(g / 2) : g, v: al.length ? 2 : 3 }); }
  const ne = filaE(D.erros.filter(ativo)).length; if (ne >= 3) al.push({ t: "erros", meta: Math.min(meia ? 6 : 12, ne), v: 1 });
  return al.length ? { id: semHoje(), criada: new Date().toISOString(), ini: h === semHoje() ? h : D.missoes.length ? semHoje() : h, alvos: al, ganhos: {} } : null;
}
function missaoGarante() { if (!LISTA.length || missaoDe(semHoje())) return; const d = missaoNova(); if (d) { D.missoes.push(d); D.missoes = D.missoes.slice(-60); salva(); } }
function missaoConta(m, a) {
  const fim = addD(m.id, 7), desde = m.ini === m.id ? "" : m.criada;
  return a.t === "secao" ? D.tentativas.filter(t => t.data >= m.ini && t.data < fim && (t.quando || "9") >= desde).reduce((n, t) => n + ((t.secoes || {})[a.s] || {}).a || 0, 0)
    : new Set(D.erros.filter(e => e.feito_em && e.feito_em >= desde && diaLoc(e.feito_em) >= m.ini && diaLoc(e.feito_em) < fim).map(chaveErro)).size;
}
const missaoAnda = m => lista(m.alvos).map((a, i) => { const n = (m.ganhos || {})[i] ? a.meta : Math.min(a.meta, missaoConta(m, a)); return { ...a, i, n, ok: n >= a.meta }; });
const alvoNome = a => a.t === "erros" ? "Refazer erros" : secNome(a.s) || a.s;
/* bateu um alvo: grava em ganhos e comemora, uma vez só (depois da comemoração do quiz, se houve) */
let misT = null;
function missaoConfere(ms) {
  clearTimeout(misT); misT = setTimeout(() => {
    const m = missaoDe(semHoje()); if (!m || play && !play.fim) return;
    const l = missaoAnda(m), nv = l.filter(a => a.ok && !(m.ganhos || {})[a.i]); if (!nv.length) return;
    const em = new Date().toISOString(), tudo = l.every(a => a.ok); m.ganhos = { ...m.ganhos, ...Object.fromEntries(nv.map(a => [a.i, em])), ...(tudo ? { tudo: em } : {}) }; salva();
    if (!play && view === "inicio") { const y = scrollY; render(); scrollTo({ top: y }); }
    VISUAL.festa(tudo ? "Missão completa!" : "Alvo batido!", tudo ? `${l.reduce((n, a) => n + a.n * a.v, 0)} pontos nesta semana` : alvoNome(nv[0]) + (nv[0].v > 1 ? ": vale " + nv[0].v + " por acerto" : ""));
  }, ms || 400);
}
function comecaMissao(i) {
  const a = lista((missaoDe(semHoje()) || {}).alvos)[i]; if (!a || a.t !== "secao") return; const c = base(a.s), usos = {};
  for (const x of D.tentativas) if (x.revisao || x.treino) for (const k of lista(x.itens)) usos[k] = (usos[k] || 0) + 1;
  const er = errosSec(a.s).slice(0, 5).map(itemDoErro), so = poolSec(a.s), l = embaralha(so.length).map(k => so[k]).sort((x, y) => (usos[x._k] || 0) - (usos[y._k] || 0)), v = new Set(er.map(chaveIt)), its = [...er, ...l.filter(x => !v.has(chaveIt(x)))].slice(0, 10);
  if (!its.length) return aviso("Ainda não há questões desta seção.");
  abre({ ...sessaoAvulsa("Missão: " + alvoNome(a), "revisao", embaralha(its.length).map(k => ({ ...its[k], _m: c })), "MIS-" + c), rot: "Missão da semana", rv: { ms: [{ id: null, mat: c }], reg: [], novos: 0, pre: "MIS", tit: "Missão: " + alvoNome(a), alvo: a.s, conta: "Conta para a missão da semana." }, volta: ["#inicio", "Voltar ao início"] });
}
function missaoCard() {
  const m = missaoDe(semHoje()); if (!m || !lista(m.alvos).length) return "";
  const l = missaoAnda(m), pt = l.reduce((n, a) => n + a.n * a.v, 0), tot = l.reduce((n, a) => n + a.meta * a.v, 0), ok = l.every(a => a.ok);
  const li = a => `<div class="mi ${a.ok ? "ok" : ""}">${a.t === "secao" ? icone(base(a.s)) : `<span class="ic f-g" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/></svg></span>`}<div class="grow"><strong>${esc(alvoNome(a))}</strong><span class="muted">${a.t === "secao" ? esc(a.s) + " · " : ""}${a.v > 1 ? `vale ${a.v} por acerto` : "vale 1 cada"}</span><span class="mem">${barraP(Math.round(a.n / a.meta * 100), alvoNome(a), a.ok)}<b>${a.n} de ${a.meta}</b></span></div>${a.ok ? `<span class="mv" role="img" aria-label="Alvo batido">${VISTO}</span>` : a.t === "secao" ? `<button type="button" class="btn sm" data-mis="${a.i}">Treinar</button>` : `<a class="btn sm" href="#erros">Revanche</a>`}</div>`;
  const dentro = `<p class="muted" style="margin:0 0 4px">Os alvos saem de onde você mais erra, e o mais fraco vale mais. Vai até domingo, ${br5(addD(m.id, 6))}.</p>${l.map(li).join("")}`, tit = `Missão da semana <span class="nc">${ok ? `completa, ${pt} pontos` : `${pt} de ${tot} pontos`}</span>`;
  return ok ? `<details class="card mis" ${aberto("missao")}><summary><h2>${tit}</h2></summary>${dentro}</details>` : `<div class="card mis"><h2>${tit}</h2>${dentro}</div>`;
}
/* ---------- treino relâmpago (dia curto; igual à Central, 30/12) ----------
   Até REL questões, uns 15 minutos, do que mais rende hoje, nesta ordem: até 6 da matéria mais fraca que tem revisão para hoje (vale como a revisão dela); até 4 erros para rever hoje; e o resto das seções onde a pessoa mais erra (a missão primeiro).
   Grava como a Revisão do dia, com o mesmo lote: a matéria revisada vira "REV-<matéria>" e muda a data em estudos; as outras viram "REL-<matéria>", com treino true, e não mudam data nenhuma. Todas levam relampago true. Os erros seguem as regras de marcaRev. */
const REL = 12;
function itensRel() {
  const out = [], v = new Set(), ms = [], poe = (l, n) => { for (const x of l) { if (n < 1 || out.length >= REL) break; if (x.flash) continue; const k = chaveIt(x); if (v.has(k)) continue; v.add(k); out.push({ ...x, _m: x._m || base(x.s || x.qid) }); n--; } };
  const r = planoRev().hoje.map(x => x.e).find(e => quantasRev(matRev(e), 6) >= 3);
  if (r) { poe(itensRev(matRev(r), 6, 3), 6); ms.push({ id: r.id, mat: matRev(r) }); }
  poe(filaE(D.erros.filter(vencido)).map(itemDoErro), 4);
  const m = missaoDe(semHoje()), al = m ? missaoAnda(m).filter(a => a.t === "secao" && !a.ok).map(a => a.s) : [];
  for (const s of new Set([...al, ...fraqueza().map(x => x.s)])) { if (out.length >= REL) break; const p = poolSec(s); poe([...errosSec(s).map(itemDoErro), ...embaralha(p.length).map(i => p[i])], Math.min(al.includes(s) ? 4 : 3, REL - out.length)); }
  for (const c of new Set(out.map(x => x._m))) if (!ms.some(x => x.mat === c)) ms.push({ id: null, mat: c });
  return { its: embaralha(out.length).map(i => out[i]), ms: ms.filter(x => out.some(y => y._m === x.mat)) };
}
const relFeito = () => D.tentativas.some(t => t.data === hoje() && t.relampago);
function comecaRel() {
  const { its, ms } = itensRel(); if (!its.length) return aviso("Faça um quiz primeiro: o treino relâmpago sai de onde você mais erra.");
  SOM.toca("raio");
  abre({ ...sessaoAvulsa("Treino relâmpago", "revisao", its, "REL-DIA"), rot: "Treino relâmpago", rv: { ms, reg: [], novos: 0, pre: "REL", tit: "Treino relâmpago", conta: "Treino relâmpago feito." }, volta: ["#inicio", "Voltar ao início"] });
}
const RAIOS = `<svg class="raios" viewBox="0 0 360 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${["M-6 16L46 22L38 34L92 27L84 41L140 33", "M366 60L316 52L325 41L268 50L277 36L224 45", "M10 80L34 58L28 54L62 40", "M350 -6L330 16L337 20L300 34"].map((d, i) => `<g style="--d:${[0, -1.3, -2.2, -.6][i]}s"><path d="${d}" pathLength="100"/><path d="${d}" pathLength="100"/></g>`).join("")}</svg>`;
/* só para quem já fez algum quiz (antes disso não há de onde tirar as questões) e nunca no dia de uma prova do cronograma */
function relBotao() {
  if (!LISTA.length || !D.tentativas.length || (D.crono && Object.values(D.crono.dias).some(d => d && d.data === hoje() && d.tipo === "prova"))) return "";
  return `<button type="button" class="relamp" data-rel="1">${RAIOS}<svg class="rz" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2L4 13.500h6.500L9 22l10-12.500h-6.500z"/></svg><span><b>Treino relâmpago</b><small>${relFeito() ? "Já fez um hoje. Quer outro?" : "Dia curto? Treine só 15 minutos"}</small></span></button>`;
}
function ultimaTent(id) { return D.tentativas.filter(t => t.quiz === id).sort((a, b) => a.quando < b.quando ? 1 : -1)[0]; }
function botoesQuiz(q) {
  const p = D.progresso[q.id];
  const resp = p ? (p.ans || []).filter(a => a !== null && a !== undefined).length : 0;
  return `${p ? `<button class="btn main sm" data-cont="${esc(q.id)}">Continuar ${p.modo === "prova" ? "prova" : "estudo"} (${resp}/${q.questoes.length})</button>` : ""}
  <button class="btn ${p ? "" : "main "}sm" data-play="${esc(q.id)}|estudo">Modo estudo</button><button class="btn sm" data-play="${esc(q.id)}|prova">⏱ Modo prova</button>`;
}
/* ===== Materiais e Quizzes: visual novo (31/12). Só estética; as funções são as mesmas.
   Ícones e cores num lugar só: GICO (desenho) e as variáveis --gi-* / --st-* / --sc-* no CSS. Grupo novo pode trazer "icone" no grupos.json. ===== */
const GICO = {
  livro: '<path d="M4 5.500A2.500 2.500 0 016.500 3H20v15H6.500A2.500 2.500 0 004 20.500zM4 20.500A2.500 2.500 0 016.500 18H20v3H6.500A2.500 2.500 0 014 20.500M9 7.500h7"/>',
  escudo: '<path d="M12 3l8 3v6c0 4.500-3.400 8-8 9-4.600-1-8-4.500-8-9V6z"/><path d="M12 8.200l1.200 2.400 2.600.4-1.900 1.800.5 2.600-2.400-1.300-2.400 1.300.5-2.600-1.900-1.800 2.600-.4z"/>',
  cadeado: '<rect x="4.500" y="10.500" width="15" height="10" rx="2.200"/><path d="M8 10.500V7.500a4 4 0 018 0v3M8.500 15.500h.1M12 15.500h.1M15.500 15.500h.1M8.500 18h7"/>',
  moeda: '<circle cx="12" cy="12" r="8.500"/><path d="M14.600 9.300c-.5-.9-1.500-1.300-2.600-1.300-1.500 0-2.600.8-2.600 2s1.100 1.700 2.600 2 2.600.8 2.600 2-1.100 2-2.600 2c-1.200 0-2.200-.5-2.700-1.400M12 6.500V8M12 16v1.500"/>',
  balanca: '<path d="M12 4v16M8 20h8M5 7h14M12 4.500h0"/><path d="M5 7l-2.800 6h5.600zM19 7l-2.800 6h5.600zM2.200 13a2.800 2.300 0 005.600 0M16.200 13a2.800 2.300 0 005.600 0"/>',
  alvo: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.1"/>',
  doc: '<path d="M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5"/>',
  estudo: '<path d="M3 5.500c3-1.300 6-1.300 9 .5 3-1.800 6-1.800 9-.5V19c-3-1.300-6-1.300-9 .5-3-1.800-6-1.800-9-.5zM12 6v13.500"/>',
  prova: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9.500M9.500 2.500h5M12 2.500V6M18.500 6.500L20 5"/>'
};
const GICO_DE = { comuns: "livro", marituba: "escudo", anpd: "cadeado", "iss-belem": "moeda", receita: "balanca", outros: "alvo" };
const gIco = (g, cls = "") => { const k = (g && (g.icone || GICO_DE[g.id] || (g.tipo === "comum" ? "livro" : ""))) || "doc"; return `<span class="ic gi gi-${esc(k)} ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24">${GICO[k] || GICO.doc}</svg></span>`; };
/* situação do concurso pela palavra do status: inscrito (faixa dourada), inscrição aberta (lilás), sem edital (cinza), desistiu (vai para Só treino) */
function gSit(g) {
  if (g.tipo === "comum") return { k: "comum" };
  const c = provaDe(g), s = String(c.status || "").toLowerCase();
  if (/^desisti/.test(s)) return { k: "treino", t: "Só treino" };
  if (/inscrit[oa]/.test(s) && !/inscri[çc](?:[ãa]o|[õo]es)/.test(s)) return { k: "insc", t: "Inscrito" };
  if (/inscri[çc](?:[ãa]o|[õo]es)/.test(s)) return { k: "aberta", t: "Inscrição aberta", x: c.status.replace(/^inscri[çc][ãa]o\s*(de\s*)?/i, "") };
  if (/sem edital/.test(s) || !c.data) return { k: "sem", t: "Sem edital" };
  return { k: "outro", x: c.status || "" };
}
const contaDias = c => { if (!c || !c.data) return ""; const n = diasAte(c.data); return n < 0 ? "" : n === 0 ? `<span class="cdw hj"><b>Hoje</b></span>` : `<span class="cdw" aria-label="Faltam ${n} dias para a prova"><b>${n}</b>${n === 1 ? "dia" : "dias"}</span>`; };
/* barra com o número dentro: o texto aparece duas vezes, a de cima só na parte cheia (clip-path), para ler bem nos dois fundos */
const barraN = (ok, n, rot) => { const p = n ? Math.round(ok / n * 100) : 0, t = `${ok} de ${n} ${rot}`; return `<span class="ptn" role="progressbar" aria-label="${esc(t)}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${ok}" style="--p:${p}%"><u></u><em>${t}</em><em class="on" aria-hidden="true">${t}</em></span>`; };
function gCartao(x) {
  const n = fichasDe(x).length, f = faltaDe(x).length, c = provaDe(x), r = n ? progressoDe(x) : null, s = gSit(x);
  const l1 = x.tipo === "comum" ? "Valem para mais de um concurso" : [s.t ? `<span class="sp sp-${s.k}">${s.t}</span>` : "", s.x || c.data ? [s.x ? esc(s.x) : "", c.data ? "prova " + br(c.data) : ""].filter(Boolean).join(" · ") : ""].filter(Boolean).join(" ");
  const l2 = [r && r.p !== null ? `<b>${r.p}%</b> de acerto` : "", f ? `${f === 1 ? "Falta 1 item" : "Faltam " + f + " itens"} do edital sem ficha` : n && x.tipo !== "comum" ? "Todo o edital já tem ficha" : ""].filter(Boolean).join(" · ");
  return `<a class="gbtn gx st-${s.k}" href="#materiais-${esc(x.id)}">${gIco(x)}<span class="gt"><b>${esc(x.nome)}</b><small class="l1">${l1}</small>${r ? barraN(r.ok, r.n, r.n === 1 ? "ficha" : "fichas") : n ? `<small>${n} ficha${n === 1 ? "" : "s"}</small>` : ""}${l2 ? `<small>${l2}</small>` : ""}</span>${s.k === "treino" ? "" : contaDias(c)}<i aria-hidden="true">›</i></a>`;
}
V.materiais = (gid) => {
  const ord = MAT.filter(m => m && m.codigo).sort((a, b) => mid(a) < mid(b) ? -1 : 1);
  if (!GRUPOS.length) { app.innerHTML = `<div class="card"><h2>Materiais</h2>${ord.map(m => matItem(m, "")).join("") || `<p class="muted">Nenhum material cadastrado.</p>`}</div>` + ROD_MAT; return; }
  const todos = gruposTodos(), g = gid && todos.find(x => x.id === gid);
  if (g) { app.innerHTML = grupoView(g, todos) + ROD_MAT; return; }
  const ligados = new Set(todos.flatMap(x => fichasDe(x).map(f => f.m))), resto = ord.filter(m => !ligados.has(m));
  const vivos = todos.filter(x => gSit(x).k !== "treino"), treino = todos.filter(x => gSit(x).k === "treino");
  app.innerHTML = `<div class="card"><h2>O que você vai estudar?</h2><div class="grupos">${vivos.map(gCartao).join("")}</div>
  ${treino.length ? `<details class="mqtr" ${aberto("mtreino")}><summary><span>Só treino</span><span class="pill qn">${treino.length}</span><small class="muted">desistiu da inscrição, segue para treinar</small><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></summary><div class="grupos">${treino.map(gCartao).join("")}</div></details>` : ""}</div>
  ${resto.length ? `<div class="card"><h2>Guia das fichas</h2>${resto.map(m => matItem(m, "")).join("")}</div>` : ""}${ROD_MAT}`;
};
/* ---- Quizzes ---- */
let qModo = (() => { try { return localStorage.getItem("central-estudos:qmodo") === "prova" ? "prova" : "estudo"; } catch (e) { return "estudo"; } })();
const notaCls = p => p >= 80 ? "fi" : p >= 60 ? "es" : "fr";
function linhaQuiz(q) {
  const u = ultimaTent(q.id), p = D.progresso[q.id], n = q.questoes.length, resp = p ? respondidas(p) : 0, pc = u && u.total ? Math.round(u.acertos / u.total * 100) : null;
  const bt = m => `<button class="btn ${!p && qModo === m ? "main " : ""}sm mqb" data-play="${esc(q.id)}|${m}"><svg viewBox="0 0 24 24" aria-hidden="true">${GICO[m]}</svg>${m === "prova" ? "Modo prova" : "Modo estudo"}</button>`;
  return `<div class="item qi"><div class="grow"><div class="qit">${cod(q.id)}${u ? `<span class="nota ${notaCls(pc)}" aria-label="Última nota ${u.acertos} de ${u.total}"><b>${u.acertos}/${u.total}</b><small>${br(u.data).slice(0, 5)}</small></span>` : `<span class="nota nv">Novo</span>`}</div><strong>${esc(q.titulo)}</strong>
   <div class="muted">${n} questões · ${q.questoes[0].o.length} alternativas${q.ordemFixa ? " · ordem fixa (prova real)" : ""}</div>
   <div class="row mqbt">${p ? `<button class="btn main sm" data-cont="${esc(q.id)}">Continuar ${p.modo === "prova" ? "prova" : "estudo"} (${resp}/${n})</button>` : ""}${bt("estudo")}${bt("prova")}</div></div></div>`;
}
function quizGrupos() {
  const todos = gruposTodos(), comum = todos.find(x => x.tipo === "comum"), usados = new Set(), blocos = [];
  const doC = comum ? new Set(fichasDe(comum).map(f => mid(f.m))) : new Set();
  for (const g of todos) {
    const ids = new Set(fichasDe(g).map(f => mid(f.m)).filter(id => g.tipo === "comum" || !doC.has(id)));
    const ex = new Set(lista(g.extras).map(x => x && x.quiz).filter(Boolean)), qs = LISTA.filter(q => !usados.has(q.id) && (ids.has(base(q.id)) || ex.has(q.id))); qs.forEach(q => usados.add(q.id));
    if (qs.length) blocos.push([g.tipo === "comum" ? "Matérias comuns" : g.nome, "qg-" + g.id, qs, g]);
  }
  const resto = LISTA.filter(q => !usados.has(q.id)); if (resto.length) blocos.push(["Outros", "qg-outros", resto, { id: "outros" }]);
  return blocos.map(([t, k, qs, g]) => { const feitos = qs.filter(q => ultimaTent(q.id)).length;
    return `<details class="qg gx" ${aberto(k)}><summary>${gIco(g)}<span class="gt"><b>${esc(t)}</b><span class="qgs"><span class="pill qn">${qs.length} ${qs.length === 1 ? "quiz" : "quizzes"}</span><small>${feitos ? `${feitos} já ${feitos === 1 ? "feito" : "feitos"}` : "nenhum feito ainda"}</small></span></span><svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></summary><div class="qgl">${qs.map(linhaQuiz).join("")}</div></details>`; }).join("");
}
function quizTopo() {
  const r = resumo(), b = mtNivel(r), t = btxTit(r);
  return `<div class="mqtop"><span class="mqtx ${t ? "t" + t : ""}"><span class="btxi">${btxImg(t, b.n)}</span><svg class="lapis" viewBox="0 0 24 24" aria-hidden="true"><path class="lc" d="M4 20l1-4.300L15.700 5l3.300 3.300L8.300 19z"/><path class="lp" d="M4 20l1-4.300 3.300 3.300z"/><path class="lb" d="M15.700 5l1.600-1.600a1.400 1.400 0 012 0l1.300 1.300a1.400 1.400 0 010 2L19 8.300z"/></svg></span><div><h2>Quizzes</h2><p class="muted">${LISTA.length} quizzes · escolha o modo e bora</p></div></div>
  <div class="mqmodo" role="group" aria-label="Modo dos quizzes">${[["estudo", "Estudo", "Dica e correção na hora"], ["prova", "Prova", "Cronômetro, correção no fim"]].map(([m, n, s]) => `<button type="button" data-qm="${m}" aria-pressed="${qModo === m}"><span class="mqi"><svg viewBox="0 0 24 24" aria-hidden="true">${GICO[m]}</svg></span><span><b>${n}</b><small>${s}</small></span></button>`).join("")}</div>`;
}
V.quizzes = () => {
  app.innerHTML = `<div class="card mqq">${LISTA.length ? quizTopo() + `<div class="qgw">${quizGrupos()}</div>` : `<h2>Quizzes</h2><p class="muted">Nenhum quiz encontrado.</p>`}
  <details class="dob rvcf mqcf" ${aberto("qcomo")}><summary class="muted">Como funciona</summary><p class="muted"><b>Modo estudo:</b> dica opcional e correção logo após cada resposta.<br><b>Modo prova:</b> sem dica e sem correção até o fim, com cronômetro e tempo-alvo.<br>Nos dois: alternativas embaralhadas a cada tentativa, ✕ para riscar alternativa, botão Chutei e progresso salvo a cada resposta.</p><p class="muted">O modo escolhido no topo fica em destaque nos botões. A nota no canto é a da sua última tentativa.</p></details></div>`;
};
app.addEventListener("click", e => { const b = e.target.closest("[data-qm]"); if (!b) return; qModo = b.dataset.qm; try { localStorage.setItem("central-estudos:qmodo", qModo); } catch (x) {} render(); });
V.quiz = (q) => {
  const ts = D.tentativas.filter(t => t.quiz === q.id).sort((a, b) => a.quando < b.quando ? 1 : -1).slice(0, 5);
  app.innerHTML = `<div class="card">${cod(q.id)}<h2 style="margin-top:8px">${esc(q.titulo)}</h2>
  <p class="muted">${q.questoes.length} questões · tempo-alvo no modo prova: ${mm(q.questoes.length * (+q.minq || MINQ) * 60)} (${virg(+q.minq || MINQ)} min por questão)${q.ordemFixa ? " · ordem das questões fixa" : ""}</p>
  <div class="row">${botoesQuiz(q)}</div>
  ${ts.length ? `<h3 style="font-size:16px;margin:16px 0 4px">Suas últimas tentativas</h3>${ts.map(t => `<div class="item"><div class="grow">${br(t.data)} · ${t.modo === "prova" ? "prova" : "estudo"} · <b>${t.acertos}/${t.total}</b> · ${mm(t.tempo || 0)}${t.acertosNoChute ? " · " + t.acertosNoChute + " no chute" : ""}</div></div>`).join("")}` : ""}
  <div class="row"><a class="btn sm" href="#quizzes">Todos os quizzes</a></div></div>`;
};
let filtroErro = "", filtroTipo = "";
/* fazer meus erros: questões do caderno a qualquer hora. Acertar antes do dia não muda a data da revisão; errar volta para amanhã. */
const QTD = [10, 20, 40], fz = { q: "", m: "", n: 10 };
const chaveErro = e => e.quiz && Number.isInteger(e.qn) ? e.quiz + ":" + e.qn : e.id;
/* primeiro o que vence hoje, depois o que nunca foi refeito, depois o refeito há mais tempo; questão repetida entra uma vez só */
function filaE(l) {
  const v = new Set();
  return embaralha(l.length).map(i => l[i]).sort((a, b) => vencido(b) - vencido(a) || ((a.feito_em || "") < (b.feito_em || "") ? -1 : (a.feito_em || "") > (b.feito_em || "") ? 1 : 0)).filter(e => { const k = chaveErro(e); return !v.has(k) && v.add(k); });
}
function errosEscolhidos() { return filaE(D.erros.filter(e => ativo(e) && (fz.q === "hoje" ? vencido(e) : fz.q === "mat" ? base(e.codigo) === fz.m : MOT[fz.q] ? e.motivo === fz.q : true))); }
function errosPainel() {
  const ab = filaE(D.erros.filter(ativo)), nh = filaE(ab.filter(vencido)).length; if (!ab.length) return "";
  const por = {}; for (const e of ab) por[base(e.codigo)] = (por[base(e.codigo)] || 0) + 1;
  const mats = Object.entries(por).sort((a, b) => b[1] - a[1]);
  const nm = k => filaE(ab.filter(e => e.motivo === k)).length;
  if (!fz.q || (fz.q === "hoje" && !nh) || (MOT[fz.q] && !nm(fz.q))) fz.q = nh ? "hoje" : "todos";
  if (!por[fz.m]) fz.m = mats[0][0];
  const n = Math.min(fz.n, errosEscolhidos().length), op = (d, on, t, off) => `<button type="button" data-fz="${d}" aria-pressed="${on}" ${off ? "disabled" : ""}>${t}</button>`;
  return `<div class="card" id="pfazer"><h2>Fazer meus erros</h2><div class="op" role="group" aria-label="Quais erros">${op("q|hoje", fz.q === "hoje", `Para hoje (${nh})`, !nh)}${op("q|todos", fz.q === "todos", `Todos (${ab.length})`)}${op("q|mat", fz.q === "mat", "Uma matéria")}${Object.entries(MOT).filter(([k]) => nm(k)).map(([k, m]) => op("q|" + k, fz.q === k, `${m.q} (${nm(k)})`)).join("")}</div>
  ${fz.q === "mat" ? `<label for="fzmat">Matéria</label><select id="fzmat">${mats.map(([k, c]) => `<option value="${esc(k)}" ${k === fz.m ? "selected" : ""}>${esc(nomeMat(k).split(/[:(]/)[0].trim())} (${c})</option>`).join("")}</select>` : ""}
  <p style="margin:12px 0 6px;font-weight:600">Quantos de cada vez?</p><div class="op" role="group" aria-label="Quantos de cada vez">${QTD.map(x => op("n|" + x, fz.n === x, x)).join("")}</div>
  <div class="row"><button class="btn main" data-act="fazererros" style="width:100%">Começar (${n} ${n === 1 ? "erro" : "erros"})</button></div>
  <p class="muted" style="margin:10px 0 0">Acertar antes do dia não muda a data da revisão. Se errar, a questão volta amanhã.</p></div>`;
}
V.erros = () => {
  const f = filtroErro.toLowerCase();
  const lista = D.erros.filter(e => (!filtroTipo || e.tipo === filtroTipo || (filtroTipo === "revisar" && ativo(e)))
    && (!f || [e.codigo, e.assunto, e.enunciado, e.explicacao, e.quiz].join(" ").toLowerCase().includes(f))).sort((a, b) => (a.data || "") < (b.data || "") ? 1 : -1);
  const ops = [["", "Todos"], ["revisar", "Em revisão"], ["erro", "Erros"], ["erro no chute", "Erros no chute"], ["acerto no chute", "Acertos no chute"], ["em branco", "Em branco"]];
  app.innerHTML = `${errosPainel()}<div class="card"><h2>Caderno de erros</h2>
  <div class="f2"><div><label for="busca">Buscar</label><input id="busca" type="search" placeholder="Código ou assunto" value="${esc(filtroErro)}"></div>
  <div><label for="tipo">Mostrar</label><select id="tipo">${ops.map(([v, t]) => `<option value="${v}" ${v === filtroTipo ? "selected" : ""}>${t}</option>`).join("")}</select></div></div>
  <p class="muted">${lista.length} registro(s) · ${D.erros.filter(ativo).length} em revisão</p><div id="lista">
  ${lista.slice(0, 200).map(e => `<details class="item"><summary>${cod(e.codigo)}<strong>${esc(e.assunto || e.quiz)}</strong> <span class="pill ${e.tipo === "acerto no chute" ? "ch" : e.tipo === "em branco" ? "n" : "bad"}">${esc(e.tipo)}</span>${e.vezes > 1 ? ` <span class="pill n">${e.vezes}x</span>` : ""}
   <div class="muted">${br(e.data)} · ${!ativo(e) ? "revisão concluída" : proxRev(e) ? "próxima revisão: " + br(proxRev(e)) : ajustaErro(e).passou ? "a prova desta matéria já passou" : "não volta mais antes da prova"}</div></summary>
   <p style="white-space:pre-line">${esc(e.enunciado)}</p><p class="muted">Marquei: ${esc(e.marquei)}<br>Certo: ${esc(e.certo)}</p>${e.explicacao ? `<p>${esc(e.explicacao)}</p>` : ""}${ativo(e) && e.tipo !== "acerto no chute" ? `<div class="mot" role="group" aria-label="Por que errei"><p>Por que errei? <span class="nc" data-motv>${MOT[e.motivo] ? MOT[e.motivo].v : "opcional, muda como ela volta"}</span></p>${motOp(e.motivo, k => `data-motl="${esc(e.id)}|${k}"`)}</div>` : ""}
   <div class="row">${lerSec(e.codigo)}<button class="btn sm perigo" data-apaga="${esc(e.id)}">Apagar registro</button></div></details>`).join("") || `<p class="muted">Nenhum registro.</p>`}
  ${lista.length > 200 ? `<p class="muted">Mostrando 200 de ${lista.length}. Use a busca.</p>` : ""}</div></div>`;
};
V.prazos = () => {
  const fut = prazosFuturos(), pas = PRZ.filter(p => p && p.data && diasAte(p.data) < 0).sort((a, b) => a.data < b.data ? 1 : -1);
  app.innerHTML = `<div class="card"><h2>Prazos e provas</h2>${fut.length ? fut.map(linhaPrazo).join("") : `<p class="muted">Nenhum prazo pela frente.</p>`}<p class="muted">Em vermelho: 7 dias ou menos.</p></div>
  ${pas.length ? `<div class="card"><h2>Já passaram</h2>${pas.map(p => `<div class="item"><div class="grow">${esc(p.titulo)}<div class="muted">${br(p.data)}</div></div></div>`).join("")}</div>` : ""}`;
};
V.taf = () => {
  const reg = D.taf.registros.slice().sort((a, b) => a.data < b.data ? -1 : 1), M = D.taf.metas;
  const ult = k => { for (let i = reg.length - 1; i >= 0; i--) if (reg[i][k] !== undefined && reg[i][k] !== null) return reg[i][k]; };
  app.innerHTML = `<div class="card"><h2>Treino do TAF</h2><div class="grid" style="margin:0">${TESTES.map(([k, n, u]) => {
    const v = ult(k), ok = v !== undefined && v >= M[k];
    return `<div class="stat"><b style="${v === undefined ? "" : ok ? "color:var(--okb)" : "color:var(--badb)"}">${v === undefined ? "-" : esc(v)}</b><span>${n}: meta ${esc(M[k])} ${u}${v === undefined ? "" : ok ? " ✓" : " · faltam " + (M[k] - v)}</span></div>`;
  }).join("")}</div></div>
  ${TESTES.map(([k, n, u]) => {
    const pts = reg.filter(r => r[k] !== undefined && r[k] !== null).slice(-10);
    return pts.length ? `<div class="card"><h2>${n}</h2>${barras(pts.map(r => ({ rot: br(r.data).slice(0, 5), p: M[k] ? r[k] / M[k] * 100 : 0, val: r[k], cls: r[k] >= M[k] ? "ok" : "" })))}<p class="muted">Barra cheia = meta (${esc(M[k])} ${u}).</p></div>` : "";
  }).join("")}
  <div class="card"><h2>Registrar treino</h2><form id="ftaf"><div class="f2"><div><label for="t_data">Data</label><input id="t_data" type="date" value="${hoje()}" required></div>
  ${TESTES.map(([k, n, u]) => `<div><label for="t_${k}">${n} (${u})</label><input id="t_${k}" type="number" inputmode="numeric" min="0" step="1"></div>`).join("")}</div>
  <div class="row"><button class="btn main">Salvar treino</button></div></form>
  ${reg.length ? `<details style="margin-top:12px"><summary class="muted">Ver registros (${reg.length})</summary>${reg.slice().reverse().map(r => `<div class="item"><div class="grow">${br(r.data)} · ${TESTES.filter(([k]) => r[k] !== undefined && r[k] !== null).map(([k, n]) => n.split(" ")[0] + ": " + esc(r[k])).join(" · ")}</div><button class="btn sm" data-deltaf="${esc(r.id)}" aria-label="Apagar registro">✕</button></div>`).join("")}</details>` : ""}</div>
  <div class="card"><h2>Minhas metas</h2><form id="fmetas"><div class="f2">${TESTES.map(([k, n, u]) => `<div><label for="m_${k}">${n} (${u})</label><input id="m_${k}" type="number" inputmode="numeric" min="1" step="1" value="${esc(M[k])}" required></div>`).join("")}</div>
  <div class="row"><button class="btn sm">Salvar metas</button></div></form><p class="muted">Confira as metas do seu edital (variam por sexo e idade).</p></div>`;
};
/* ---------- materiais por concurso (grupos.json) ----------
   Cada grupo junta as fichas de um concurso: prefixos (ex.: ["MG"]) e/ou materias [{id, obs, secoes, menos}].
   falta: itens do edital ainda sem ficha. extras: prova anterior e cronograma. simulado: blocos da prova para o sorteio. */
const lista = x => Array.isArray(x) ? x : [];
const mid = m => String(m.codigo || "").toUpperCase();
const matPor = id => MAT.find(m => m && mid(m) === id);
const temPref = (g, id) => lista(g.prefixos).some(p => p && id.startsWith(p));
function fichasDe(g) {
  const out = new Map();
  for (const m of lista(g.materias)) if (m && matPor(m.id)) out.set(m.id, m.obs || "");
  for (const f of lista(g.falta)) if (f && f.cod && matPor(f.cod) && !out.has(f.cod)) out.set(f.cod, "");
  for (const m of MAT.filter(x => x && x.codigo).sort((x, y) => mid(x) < mid(y) ? -1 : 1)) if (temPref(g, mid(m)) && !out.has(mid(m))) out.set(mid(m), "");
  return [...out].map(([id, obs]) => ({ m: matPor(id), obs }));
}
const faltaDe = g => lista(g.falta).filter(f => f && !(f.cod && matPor(f.cod)));
const provaDe = g => { for (const id of lista(g.concursos)) { const c = CONC.find(x => x.id === id); if (c) return c; } return g; };
function gruposTodos() {
  const usados = new Set(GRUPOS.flatMap(g => lista(g.concursos)));
  const soltos = CONC.filter(c => !usados.has(c.id) && !/taf/i.test(c.nome || "")).map(c => ({ id: c.id.toLowerCase(), nome: c.nome, concursos: [c.id], solto: true }));
  const k = g => { const d = provaDe(g).data; return g.tipo === "comum" ? "0" : !d ? "2" : diasAte(d) >= 0 ? "1" + d : "3" + d; };
  return [...GRUPOS, ...soltos].sort((a, b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0);
}
function linhaProva(g) {
  const c = provaDe(g), n = c.data ? diasAte(c.data) : null;
  return [c.data ? (n >= 0 ? "prova em " + br(c.data) : "prova foi em " + br(c.data)) : "sem data de prova", c.banca && c.banca !== "a definir" ? c.banca : "", c.status || ""].filter(Boolean).join(" · ");
}
/* progresso: ficha estudada = terminou o quiz dela, registrou em Revisões ou marcou Feito em todas as partes do cronograma que mandam ler a ficha */
function filtroSec(g) {
  const ids = new Set(fichasDe(g).map(f => mid(f.m))), reg = new Map(lista(g.materias).filter(Boolean).map(m => [m.id, m]));
  return s => { const c = base(s); if (!ids.has(c)) return false; const m = reg.get(c), so = lista(m && m.secoes), fora = lista(m && m.menos), x = String(s).split("-")[1] || "";
    return !so.length && !fora.length ? true : !x ? false : so.length ? so.includes(x) : !fora.includes(x); };
}
function leituras() {
  const out = {}; if (!D.crono) return out;
  for (const d of Object.values(D.crono.dias)) { const f = D.crono.feitos[d.data] || {};
    for (const k of partesDe(d).filter(k => f[k] || !d.hist)) for (const c of new Set([...plano(d[k]).toUpperCase().matchAll(/\b((?:NC|MG|FT)\d+)\b(?!-[A-RT-Z])/g)].map(x => x[1]))) { const o = out[c] = out[c] || { t: 0, f: 0 }; o.t++; if (f[k]) o.f++; } }
  return out;
}
const respondidas = p => lista(p && p.ans).filter(a => a !== null && a !== undefined).length;
function situacao(id, ler) {
  const l = ler[id];
  if (D.estudos.some(e => e.id === id) || (l && l.t && l.f === l.t)) return "ok";
  return (l && l.f) || Object.entries(D.progresso).some(([q, p]) => base(q) === id && respondidas(p)) ? "and" : "";
}
function progressoDe(g) {
  const ler = leituras(), ids = fichasDe(g).map(f => mid(f.m)), st = Object.fromEntries(ids.map(i => [i, situacao(i, ler)])), cai = filtroSec(g); let a = 0, t = 0;
  for (const x of D.tentativas) { if (x.secoes) { for (const [s, v] of Object.entries(x.secoes)) if (cai(s)) { a += v.a || 0; t += v.t || 0; } } else if (cai(base(x.quiz))) { a += x.acertos || 0; t += x.total || 0; } }
  return { st, n: ids.length, ok: ids.filter(i => st[i] === "ok").length, and: ids.filter(i => st[i] === "and"), a, t, p: t ? Math.round(a / t * 100) : null };
}
const juntaE = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
const barraP = (p, rot, verde) => `<span class="pt ${verde ? "g" : ""}" role="progressbar" aria-label="${esc(rot)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><u style="width:${p}%"></u></span>`;
/* o que ficou aberto na aba Materiais continua aberto quando a página se redesenha */
const abertos = new Set(), aberto = k => `${abertos.has(k) ? "open" : ""} data-ab="${esc(k)}"`;
app.addEventListener("toggle", e => { const k = e.target.dataset?.ab; if (k && e.target.isConnected) abertos[e.target.open ? "add" : "delete"](k); }, true);
function progressoHTML(g) {
  const r = progressoDe(g), nf = faltaDe(g).length; if (!r.n) return "";
  const com = g.tipo === "comum", sub = [r.t ? `${r.a} certas em ${r.t} (meta: 80%)` : "", r.and.length ? "Em andamento: " + esc(juntaE(r.and)) : ""].filter(Boolean).join(" · ");
  return `<div class="pgs"><div class="pg"><b>${r.ok} de ${r.n}</b><span>Fichas estudadas</span>${barraP(Math.round(r.ok / r.n * 100), "Fichas estudadas", r.ok === r.n)}</div>
  <div class="pg"><b>${r.p === null ? "sem dados" : r.p + "%"}</b><span>Acerto nas questões</span>${barraP(r.p || 0, "Acerto nas questões", r.p >= 80)}</div></div>
  <details class="dob" style="margin-top:4px" ${aberto("conta")}><summary class="muted">${sub || "O que conta aqui"}</summary>${com ? "" : `<p class="muted">${nf ? `Conta só as fichas prontas. ${nf === 1 ? "Falta 1 item" : "Faltam " + nf + " itens"} do edital sem ficha.` : "Toda matéria deste edital já tem ficha."}</p>`}<p class="muted">A ficha conta como estudada quando você termina o quiz dela, registra o assunto em Revisões ou marca como Feito todas as horas do seu cronograma que mandam ler a ficha. ${r.t ? "" : "O acerto aparece quando você terminar um quiz " + (com ? "destas matérias" : "deste concurso") + ", e a meta é 80%. "}O acerto soma todas as vezes que você fez as questões, ${com ? "em todas as seções destas matérias" : "só nas seções que caem neste concurso"}.</p></details>`;
}
/* simulado por concurso: sorteia questões dos quizzes na divisão da prova */
const simDe = g => g && g.simulado && lista(g.simulado.blocos).length ? g.simulado : null;
const simId = g => "SIM-" + g.id.toUpperCase();
const chaveIt = it => it.qid + ":" + it.j;
const num = x => String(Math.round(x * 100) / 100).replace(".", ",");
const horas = m => { m = Math.round(m); const h = Math.floor(m / 60), x = m % 60; return h ? h + "h" + (x ? pad(x) : "") : x + " min"; };
function planoSim(g) {
  const sim = simDe(g), cai = filtroSec(g), pular = new Set(lista(sim.pular));
  const blocos = lista(sim.blocos).map(b => {
    const de = lista(b.de).map(p => { const pool = [];
      for (const q of LISTA) if (!q.ordemFixa && lista(p.f).includes(base(q.id))) q.questoes.forEach((it, j) => { const k = q.id + ":" + j; if (!pular.has(k) && cai(it.s || base(q.id))) pool.push({ ...it, qid: q.id, j, _k: k }); });
      return { pool, n: Math.min(p.n ?? b.n, pool.length) }; });
    return { nome: b.nome, n: b.n, pts: b.pts || 0, de, tem: Math.min(b.n, de.reduce((a, p) => a + p.n, 0)) }; });
  const n = blocos.reduce((a, b) => a + b.tem, 0), tot = sim.questoes || blocos.reduce((a, b) => a + b.n, 0);
  const curtas = sim.alternativas ? [...new Set(blocos.flatMap(b => b.de.flatMap(p => p.pool.filter(x => x.o.length < sim.alternativas).map(x => base(x.qid)))))] : [];
  return { sim, blocos, n, tot, parcial: n < tot, curtas, minq: +sim.minq || MINQ };
}
/* proporcional ao tamanho de cada seção; dentro da seção, primeiro o que caiu menos nos seus simulados anteriores */
function sorteia(pool, n, usos) {
  const sec = {}; for (const x of pool) (sec[x.s || x.qid] = sec[x.s || x.qid] || []).push(x);
  const nomes = Object.keys(sec), ord = embaralha(nomes.length).map(i => nomes[i]);
  for (const s of nomes) sec[s] = embaralha(sec[s].length).map(i => sec[s][i]).sort((a, b) => (usos[a._k] || 0) - (usos[b._k] || 0));
  const vagas = ord.flatMap(s => sec[s].map(() => s)), passo = vagas.length / n, ini = Math.random() * passo;
  return Array.from({ length: n }, (_, i) => sec[vagas[Math.min(vagas.length - 1, Math.floor(ini + i * passo))]].shift()).filter(Boolean);
}
function permSim(it, alvo) {
  const p = embaralha(it.o.length); if (!alvo || it.o.length <= alvo) return p;
  const err = p.filter(k => k !== it.c), maior = err.reduce((a, b) => it.o[b].length > it.o[a].length ? b : a), sai = err.filter(k => k !== maior).slice(0, it.o.length - alvo);
  return p.filter(k => !sai.includes(k));
}
function novoSim(g, p) {
  const pl = planoSim(g); let items, perm;
  if (p) {
    items = lista(p.itens).map((k, i) => { const [id, j] = String(k).split(":"), it = QUIZ[id] && QUIZ[id].questoes[+j]; return it ? { ...it, qid: id, j: +j, b: lista(p.blocos)[i] ?? 0 } : null; });
    perm = lista(p.perm).map(x => lista(x).slice());
    if (!items.length || perm.length !== items.length || items.some((it, i) => !it || !perm[i].includes(it.c) || perm[i].some(k => it.o[k] === undefined))) return null;
  } else {
    const usos = {}; for (const t of D.tentativas) if (t.simulado) for (const k of lista(t.itens)) usos[k] = (usos[k] || 0) + 1;
    items = pl.blocos.flatMap((b, ib) => { const l = b.de.flatMap(x => x.n ? sorteia(x.pool, x.n, usos) : []).slice(0, b.tem); return embaralha(l.length).map(i => ({ ...l[i], b: ib })); });
    if (!items.length) return null;
    perm = items.map(it => permSim(it, pl.sim.alternativas));
  }
  const n = items.length;
  return {
    qid: simId(g), titulo: "Simulado sorteado: " + (g.curto || g.nome), modo: "prova", minq: pl.minq, salvar: true,
    sim: { gid: g.id, blocos: pl.blocos.map(({ nome, n, pts, tem }) => ({ nome, n, pts, tem })), tot: pl.tot, parcial: n < pl.tot, total: pl.sim.total, minimo: pl.sim.minimo },
    items, perm, i: p ? Math.min(p.i || 0, n - 1) : 0,
    ans: Array.from({ length: n }, (_, k) => { const a = p && lista(p.ans)[k]; return Number.isInteger(a) && perm[k].includes(a) ? a : null; }),
    chute: Array.from({ length: n }, (_, k) => !!(p && lista(p.chute)[k])),
    risc: Array.from({ length: n }, (_, k) => p && Array.isArray(lista(p.risc)[k]) ? p.risc[k].slice() : []),
    elapsed: p ? +p.elapsed || 0 : 0, t0: Date.now(), hint: false, fim: false, confirmar: false
  };
}
function abrirSim(gid, novo) {
  const g = gruposTodos().find(x => x.id === gid); if (!g || !simDe(g)) return;
  const p = D.progresso[simId(g)];
  if (novo && p && respondidas(p) && !confirm("Você tem um simulado em andamento. Descartar e sortear outro?")) return;
  const x = novoSim(g, novo ? null : p);
  if (!x) { const m = document.getElementById("simMsg"); if (m) m.textContent = novo ? "Ainda não há questões para sortear." : "As questões mudaram desde o sorteio. Toque em Sortear outro."; return; }
  abre(x); salvaProgresso();
}
const simPlacar = ok => play.sim.blocos.map((b, i) => { const ks = play.items.map((_, k) => k).filter(k => play.items[k].b === i); return { ...b, a: ks.filter(k => ok[k]).length, t: ks.length }; });
const simNota = ok => { const l = simPlacar(ok); return { nota: Math.round(l.reduce((s, b) => s + b.a * b.pts, 0) * 100) / 100, total: play.sim.total || l.reduce((s, b) => s + b.t * b.pts, 0) }; };
function simResultado(ok) {
  const l = simPlacar(ok), m = play.sim, x = simNota(ok);
  return `${m.parcial ? `<div class="box av"><strong>Simulado parcial:</strong> ${play.items.length} das ${m.tot} questões da prova. O placar não vale como nota do concurso.</div>` : `<p>Nota pelo edital: <b>${num(x.nota)} de ${num(x.total)}</b>${m.minimo ? ` · mínimo: ${num(m.minimo)}${x.nota >= m.minimo ? "" : ' · <span style="color:var(--badb)">abaixo do mínimo</span>'}` : ""}</p>`}
  <div class="sb">${l.map(b => `<span class="${b.t ? "" : "fora"}">${esc(b.nome)}</span><b class="${b.t ? "" : "fora"}">${b.t ? b.a + " de " + b.t : "ficou de fora"}</b>`).join("")}</div>`;
}
/* ---------- quanto eu faria hoje (igual à Central, 27/12; os acertos são os deste aparelho) ----------
   Estimativa da nota pela divisão da prova (simulado.blocos do grupo) e pelos acertos salvos em tentativas, só nas seções que caem. Só lê dados.
   Por matéria valem as últimas 40 respostas, puxadas um pouco para o chute quando são poucas (3 respostas de chute somadas). Matéria com menos de 5 respostas conta como chute (1 dividido pelo número de alternativas), e a nota da prova inteira só aparece quando metade dos pontos já foi treinada, para não mostrar um número sem base.
   O que mais aumenta = a matéria com mais pontos entre o acerto de hoje e a meta de 80% (ou 95%, se todas já passaram da meta). Prova sem número de alternativas (certo ou errado com desconto) fica de fora. */
const EMIN=5,EULT=40;
function estima(g,ate){
  const sim=simDe(g);if(!sim?.alternativas)return null;
  const ch=1/sim.alternativas,cai=filtroSec(g),mats=new Map(),tent=D.tentativas.filter(t=>!ate||(t.data||"")<ate).sort((a,b)=>(a.quando||a.data||"")<(b.quando||b.data||"")?1:-1);
  for(const b of lista(sim.blocos)){const de=lista(b.de).filter(p=>lista(p.f).length),l=de.length?de.map(p=>[lista(p.f),p.n??b.n]):[[[null],b.n]];
    for(const[f,n]of l)for(const c of f){const k=c||"_"+b.nome,m=mats.get(k)||{c,nome:c?nomeMat(c):b.nome,n:0,v:0,a:0,t:0};m.n+=n/f.length;m.v+=n/f.length*(b.pts||0);mats.set(k,m)}}
  for(const x of tent){const l=x.secoes?Object.entries(x.secoes).filter(([s])=>cai(s)).map(([s,v])=>[base(s),v.a||0,v.t||0]):cai(base(x.quiz))?[[base(x.quiz),x.acertos||0,x.total||0]]:[],soma={};
    for(const[c,a,t]of l){const y=soma[c]=soma[c]||[0,0];y[0]+=a;y[1]+=t}
    for(const[c,[a,t]]of Object.entries(soma)){const m=mats.get(c);if(m&&t&&m.t<EULT){const q=Math.min(1,(EULT-m.t)/t);m.a+=a*q;m.t+=t*q}}}
  const l=[...mats.values()];for(const m of l){m.tem=m.t>=EMIN;m.p=m.tem?(m.a+3*ch)/(m.t+3):ch}
  const total=l.reduce((s,m)=>s+m.v,0),feito=l.filter(m=>m.tem).reduce((s,m)=>s+m.v,0),nota=l.reduce((s,m)=>s+m.v*m.p,0),alvo=l.some(m=>m.c&&m.p<.8)?.8:.95;
  const mais=l.filter(m=>m.c&&FICHAS.some(y=>y&&y.id===m.c)).map(m=>({...m,g:Math.max(0,alvo-m.p)*m.v})).filter(m=>m.g>0).sort((a,b)=>b.g-a.g)[0]||null;
  return{l:l.sort((a,b)=>b.v-a.v),total:sim.total||total,k:(sim.total||total)/(total||1),nota,feito:total?feito/total:0,alvo,mais,min:sim.minimo,ch,n:l.filter(m=>m.tem).length};
}
const n1=x=>x.toFixed(1).replace(".",",");
/* ---------- poder para a prova e missão do dia (31/12, no lugar do "Quanto eu faria hoje"; escolha dele) ----------
   Poder (0 a 1): cada matéria da prova pesa o que vale nela e enche com as últimas respostas (até 20) e com o acerto (até 80%). Só lê dados (estima).
   Níveis do poder: Aquecendo, Pegando ritmo (25%), Quase pronto (50%), Pronto pra prova (80%). O fogo atrás do texugo muda de cor e cresce a cada nível (cores em --pf-*, nada de verde).
   Missão do dia: D.missaoDia = [{ id: AAAA-MM-DD, g: concurso, c: matéria, ganho: ISO }]. A matéria é a que mais aumenta a nota na primeira vez que o cartão aparece no dia e fica a mesma até meia-noite.
   Responder MDQ questões dela no dia (quizzes, revisões e simulado contam, pelas tentativas) vale MDP pontos no nível da matéria (pontosDe). */
const PWLV = [{ n: "Aquecendo", d: 0 }, { n: "Pegando ritmo", d: .25 }, { n: "Quase pronto", d: .5 }, { n: "Pronto pra prova", d: .8 }], MDQ = 10, MDP = 20;
const pwPoder = x => { const t = x.l.reduce((s, m) => s + m.v, 0) || 1; return x.l.reduce((s, m) => s + m.v * Math.min(1, m.t / 20) * Math.min(1, (m.tem ? m.p : 0) / .8), 0) / t; };
const pwNv = p => PWLV.reduce((k, l, j) => p >= l.d ? j : k, 0);
const pwCurto = n => String(n).split(/:\s|\s\(/)[0];
const PWRAIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2L4 13.500h6.500L9.500 22 20 9.800h-6.700z"/></svg>`;
const PWALVO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.600" class="c"/></svg>`;
function pwAura(lv) {
  const k = [.78, .92, 1.06, 1.2][lv];
  const ch = (x, h, w, r, j) => `<g transform="translate(${x} 150) rotate(${r})"><path style="animation-delay:-${(j * .23).toFixed(2)}s" d="M0 0C${-w} -${h * k * .25} ${-w * .7} -${h * k * .7} 0 -${h * k}C${w * .7} -${h * k * .7} ${w} -${h * k * .25} 0 0Z"/></g>`;
  const fora = [[-58, 70, 18, -24], [-40, 96, 20, -12], [-18, 118, 22, -4], [6, 128, 22, 2], [30, 112, 21, 9], [50, 92, 19, 18], [64, 66, 16, 28]], dentro = fora.map(([x, h, w, r]) => [x * .82, h * .72, w * .7, r]);
  const raios = lv === 3 ? `<g class="rr">${[[-80, 60, -20], [80, 50, 18], [-70, 18, 10], [72, 14, -12]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.9)"><path style="animation-delay:-${(i * .6).toFixed(1)}s" d="M5-16L-7 2H-1L-3 16 8-2H2Z"/></g>`).join("")}</g>` : "";
  return `<svg class="pwaura" viewBox="-100 -40 200 210" aria-hidden="true"><defs><radialGradient id="pwg${lv}" cx="50%" cy="66%" r="50%"><stop offset="0" stop-color="var(--fl)" stop-opacity=".9"/><stop offset="1" stop-color="var(--fl)" stop-opacity="0"/></radialGradient></defs><ellipse class="gl" cx="0" cy="104" rx="92" ry="74" fill="url(#pwg${lv})"/><g class="f1">${fora.map((a, j) => ch(...a, j)).join("")}</g><g class="f2">${dentro.map((a, j) => ch(...a, j + 3)).join("")}</g>${raios}<g class="fa">${[[-74, 40], [72, 30], [-62, 4], [58, 0], [-84, 84], [84, 70]].map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${i % 2 ? .5 : .38})"><path style="animation-delay:-${i * .4}s" d="M0-12L3-3 12 0 3 3 0 12-3 3-12 0-3-3z"/></g>`).join("")}</g><ellipse class="chao" cx="0" cy="160" rx="62" ry="9"/></svg>`;
}
function pwBarra(p) {
  const i = pwNv(p), seg = PWLV.map((l, j) => { const a = l.d, b = (PWLV[j + 1] || { d: 1 }).d; return Math.max(0, Math.min(1, (p - a) / (b - a))); });
  return `<div class="pwbar" role="progressbar" aria-label="Poder para a prova" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"><i class="pwr">${PWRAIO}</i>${seg.map(f => `<span class="pws ${f >= 1 ? "cheio" : f > 0 ? "meio" : ""}"><u style="width:${Math.round(f * 100)}%"></u></span>`).join("")}</div><div class="pwlb" aria-hidden="true"><i></i>${PWLV.map((l, j) => `<span class="${j === i ? "on" : j < i ? "ok" : ""}">${l.n}</span>`).join("")}</div>`;
}
/* missão do dia: garante a do concurso hoje, conta as questões da matéria no dia e comemora uma vez só */
function mdHoje(g, x) {
  const id = hoje(); let d = lista(D.missaoDia).find(y => y.id === id && y.g === g.id);
  if (!d && x.mais) { d = { id, g: g.id, c: x.mais.c }; D.missaoDia.push(d); D.missaoDia = D.missaoDia.slice(-90); salva(); }
  return d || null;
}
const mdConta = d => D.tentativas.filter(t => t.data === d.id).reduce((n, t) => n + (t.secoes && Object.keys(t.secoes).length ? Object.entries(t.secoes).filter(([s]) => base(s) === d.c).reduce((k, [, v]) => k + (v.t || 0), 0) : base(t.quiz || "") === d.c ? t.total || 0 : 0), 0);
let mdT = null;
function mdConfere(ms) {
  clearTimeout(mdT); mdT = setTimeout(() => {
    if (play && !play.fim) return;
    const l = lista(D.missaoDia).filter(y => y.id === hoje() && !y.ganho && mdConta(y) >= MDQ); if (!l.length) return;
    const em = new Date().toISOString(); for (const d of l) d.ganho = em; salva();
    VISUAL.festa("Missão do dia cumprida!", `+${MDP} pontos em ${pwCurto(nomeMat(l[0].c))}`);
  }, ms);
}
function mdBloco(m, x, d) {
  const qz = LISTA.filter(q => base(q.id) === m.c && (!q.desde || q.desde <= hoje())).map(q => q.id).sort()[0], gn = Math.max(0, x.alvo - m.p) * m.v, n = Math.min(MDQ, mdConta(d)), ok = !!d.ganho;
  return `<div class="esm qs2 ${ok ? "ok" : ""}"><div class="q2t"><span class="q2i">${PWALVO}</span><span class="q2n">${ok ? "Missão cumprida" : "Missão do dia"}</span><span class="q2p">${ok ? `+${MDP} ganhos` : `+${MDP} pontos`}</span></div>
  <p><small>O que mais aumenta sua nota agora</small><b>${esc(m.nome)}</b><span>${m.tem ? `Você acerta ${Math.round(m.a / m.t * 100)}%. Chegando a ${Math.round(x.alvo * 100)}%, são` : `Vale ${num(m.v * x.k)} de ${num(x.total)} pontos, e você ainda não treinou. Chegando a ${Math.round(x.alvo * 100)}%, são`} cerca de ${n1(gn * x.k)} ponto${gn * x.k >= 1.95 ? "s" : ""} a mais.</span></p>
  <div class="q2b"><span>${ok ? "Amanhã sai outra missão." : `Responda ${MDQ} questões hoje`}</span><b>${ok ? MDQ : n} de ${MDQ}</b></div>${barraP(ok ? 100 : Math.round(n / MDQ * 100), "Missão do dia")}
  <div class="row"><a class="btn main" href="#ficha-${m.c.toLowerCase()}">Ler a ficha</a>${qz ? `<a class="btn" href="#quiz-${esc(qz.toLowerCase())}">Fazer o quiz</a>` : ""}</div></div>`;
}
function estimaCard(g) {
  const x = estima(g), pv = provaDe(g).data; if (!x || pv && diasAte(pv) <= 0) return "";
  const p = pwPoder(x), i = pwNv(p), nx = PWLV[i + 1], nm = Math.max(1, ...Object.values(resumo().niv)), d = mdHoje(g, x), m = d && (x.l.find(y => y.c === d.c) || x.mais);
  return `<div class="card est pw1" id="estima" data-alvo="estima"><h2 tabindex="-1">Poder para a prova <span class="nc">${esc(g.curto || g.nome)}</span></h2>
  <div class="pwtop"><div class="pwtx lv${i + 1}">${pwAura(i)}${evo(nm)}</div><div class="pwin"><small>Nível ${i + 1} de 4 · ${Math.round(p * 100)}%</small><b class="pwlv">${PWLV[i].n}</b><p>Cada questão desta prova enche a barra.</p></div></div>
  ${pwBarra(p)}
  <p class="pwnx">${nx ? `Faltam <b>${Math.max(1, Math.round((nx.d - p) * 100))}%</b> para <b>${nx.n}</b>.` : "Barra cheia. Agora é manter o ritmo até a prova."}</p>
  ${m ? mdBloco(m, x, d) : ""}
  <details class="dob" ${aberto("est-" + g.id)}><summary class="muted">Matéria por matéria e como a barra enche</summary><div class="sb">${x.l.map(m => `<span class="${m.tem ? "" : "fora"}">${esc(m.nome)}</span><b class="${m.tem ? "" : "fora"}">${m.tem ? Math.round(m.a / m.t * 100) + "% de acerto" : m.c ? "sem treino" : "sem ficha"}</b>`).join("")}</div>
  <p class="muted">Cada matéria pesa o que vale na prova e enche a barra com as suas últimas respostas, até 20, e com o acerto, até 80%. Aquecendo vai até 25%, Pegando ritmo até 50%, Quase pronto até 80% e daí em diante é Pronto pra prova.</p>
  <p class="muted">A missão do dia é a matéria que mais aumenta sua nota agora, e fica a mesma até meia-noite. Responda ${MDQ} questões dela no dia, em quiz, revisão ou simulado, e ganhe ${MDP} pontos no nível dessa matéria.</p></details></div>`;
}

function simCard(g) {
  if (!simDe(g)) return "";
  const pl = planoSim(g), s = pl.sim, p = D.progresso[simId(g)], fora = pl.blocos.filter(b => b.tem < b.n);
  const ult = D.tentativas.filter(t => t.quiz === simId(g)).sort((a, b) => (a.quando || "") < (b.quando || "") ? 1 : -1);
  if (!pl.n) return "";
  const av = [pl.parcial ? `<strong>Simulado parcial.</strong> Ficam de fora, por falta de questões: ${esc(juntaE(fora.map(b => b.nome + " (" + (b.n - b.tem) + ")")))}.` : "", ...lista(s.avisos).map(rico), pl.curtas.length ? `<strong>Formato diferente.</strong> A prova tem ${s.alternativas} alternativas, e as questões da ${esc(juntaE(pl.curtas))} têm uma a menos.` : ""].filter(Boolean);
  return `<div class="card" id="simulado" data-alvo="simulado"><h2 tabindex="-1">Treino <span class="nc">simulado deste concurso</span></h2><p style="margin:0">${pl.parcial ? `<strong>${pl.n} questões</strong>, das ${pl.tot} da prova, em ${horas(pl.n * pl.minq)}.` : `<strong>${pl.n} questões em ${horas(pl.n * pl.minq)}</strong>, como na prova.`} Sorteio novo a cada vez, sem correção até o fim.</p>
  ${av.map(x => `<div class="box av">${x}</div>`).join("")}
  <div class="row">${p ? `<button class="btn main" data-sim="${esc(g.id)}|cont">Continuar (${respondidas(p)}/${lista(p.itens).length})</button><button class="btn" data-sim="${esc(g.id)}|novo">Sortear outro</button>` : `<button class="btn main" data-sim="${esc(g.id)}|novo">${ult.length ? "Sortear outro simulado" : "Sortear simulado"}</button>`}</div>${GX.domBotao(g.id,!!p)}
  <p class="muted" id="simMsg" role="status" style="margin:4px 0 0"></p>
  ${ult.length ? `<p class="muted" style="margin:4px 0 0">Último: ${ult[0].acertos} de ${ult[0].total} em ${br(ult[0].data)}${ult[0].nota != null ? " · nota " + num(ult[0].nota) : ""}${ult.length > 1 ? " · " + ult.length + " simulados feitos" : ""}</p>` : ""}
  <details style="margin-top:8px"><summary class="muted">Como o sorteio é montado</summary><div class="sb">${pl.blocos.map(b => `<span class="${b.tem ? "" : "fora"}">${esc(b.nome)}</span><b class="${b.tem ? "" : "fora"}">${b.tem === b.n ? b.n : b.tem + " de " + b.n}</b>`).join("")}</div>${lista(s.como).map(x => `<p class="muted">${rico(x)}</p>`).join("")}<p class="muted">O resultado entra nas suas métricas e os erros vão para o caderno. O simulado não marca ficha como estudada.</p>${s.fonte ? `<p class="muted">Fonte: ${esc(s.fonte)}</p>` : ""}</details></div>`;
}
const LIVRO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 3 5v13.500c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V5c-4-.5-7 0-9 1.500zM12 6.500V20"/></svg>`;
const fileiras = l => { const n = l.length, r = n % 3, k = n === 1 ? 1 : r === 1 ? 4 : r === 2 ? 2 : 0; return l.map((x, i) => i < n - k ? x : x.replace('class="btn', 'class="btn ' + (n === 1 ? "m1" : "m2"))); };
function matItem(m, obs, st) {
  const ks = re => Object.keys(m).filter(k => re.test(k) && url(m[k])).sort();
  const bt = (re, n) => ks(re).map((k, i, a) => `<a class="btn sm" href="${esc(m[k])}" target="_blank" rel="noopener">${n}${a.length > 1 ? " " + (i + 1) : ""}</a>`);
  /* Um botão só para a ficha: o dourado, em cima. Embaixo, Mapa e Quiz primeiro e o resto depois; as fileiras fecham sempre a largura toda (três por fileira; sobrando, duas) */
  const id = mid(m), mp = bt(/^mapa/, "Mapa"), qz = LISTA.filter(q => base(q.id) === id).map((q, i, a) => `<a class="btn main sm" href="#quiz-${esc(q.id.toLowerCase())}">Quiz${a.length > 1 ? " " + (i + 1) : ""}</a>`);
  const fc = conjuntosDe(id).map((x, i, a) => `<button class="btn sm ${a.length > 1 ? "fx" : ""}" data-fcmat="${esc(x.id)}">Flashcards${a.length > 1 ? " " + (i + 1) : ""}</button>`);
  const fi = mid(m) === "00" ? [`<a class="btn sm ler" href="#legenda">${LIVRO}Ler aqui</a>`] : arqFicha(m) ? [`<a class="btn sm ler" href="${linkFicha(id)}">${LIVRO}Ler a ficha</a>`] : bt(/^ficha/, "Abrir");
  const re = [...mp.slice(0, 1), ...qz.slice(0, 1), ...mp.slice(1), ...qz.slice(1), ...bt(/^leiseca/, "Lei seca"), ...fc, ...bt(/^cronograma/, "Cronograma")], bs = [...fi, ...fileiras(re)], um = bs.length === 1;
  const [, nome, det] = String(m.titulo || "").match(/^([^:]{3,60}):\s+(.+)$/) || [0, m.titulo, ""], [, o1, o2] = String(obs || "").match(/^(.{15,90}?\.)\s+(?=[A-ZÀ-Ý])(.+)$/) || [0, obs, ""];
  return `<div class="item mat ${um ? "um" : ""}"><div class="grow"><div class="mt">${icone(m.codigo)}<div class="grow f-${visual(m.codigo)?.f || "d"}"><span class="cdm">${m.codigo === "00" ? "Legenda" : esc(m.codigo)}</span><strong>${esc(nome)}${st ? ` <span class="pill ${st === "ok" ? "ok" : "ch"}">${st === "ok" ? "✓ estudada" : "em andamento"}</span>` : ""}</strong></div></div>${det ? `<div class="muted">${esc(det[0].toUpperCase() + det.slice(1))}</div>` : ""}${o2 ? `<details ${aberto("obs-" + id)}><summary class="muted">${esc(o1)}</summary><div class="muted">${esc(o2)}</div></details>` : o1 ? `<div class="muted">${esc(o1)}</div>` : ""}${um ? "" : `<div class="mb">${bs.join("")}</div>`}</div>${um ? bs[0] : ""}</div>`;
}
const ROD_MAT = `<p class="muted">As fichas abrem aqui mesmo, no botão dourado. Mapas e lei seca abrem no Google Drive, em outra aba.</p>`;
function grupoView(g, todos) {
  const fs = fichasDe(g), comum = todos.find(x => x.tipo === "comum"), ehC = m => comum && temPref(comum, mid(m)), souC = g.tipo === "comum", falta = faltaDe(g), st = progressoDe(g).st;
  const caiEm = m => todos.filter(x => x.tipo !== "comum" && fichasDe(x).some(f => f.m === m)).map(x => x.curto || x.nome).join(", ");
  const bloco = (t, l) => l.length ? `<div class="card"><h2>${t} <span class="qt">${l.length} ficha${l.length === 1 ? "" : "s"}</span></h2>${l.map(f => matItem(f.m, souC ? (caiEm(f.m) ? "Cai em: " + caiEm(f.m) : "") : f.obs, st[mid(f.m)])).join("")}</div>` : "";
  const ex = lista(g.extras).map(x => { const q = x.quiz && QUIZ[x.quiz], h = q ? "#quiz-" + q.id.toLowerCase() : url(x.url); return h ? `<div class="item mat um"><div class="grow"><strong>${esc(x.t)}</strong>${x.obs ? `<div class="muted">${esc(x.obs)}</div>` : ""}</div><a class="btn ${q ? "main " : ""}sm" href="${esc(h)}"${q ? "" : ' target="_blank" rel="noopener"'}>${q ? "Abrir prova" : "Abrir"}</a></div>` : ""; }).join("");
  const onde = { geral: "Vão entrar em fichas gerais", so: "Fichas só deste concurso" }, liF = l => `<ul class="falta">${l.map(f => `<li><strong>${esc(f.t)}</strong>${f.obs ? `<div class="muted">${esc(f.obs[0].toUpperCase() + f.obs.slice(1))}</div>` : ""}</li>`).join("")}</ul>`;
  const faltaH = [["", falta.filter(f => !onde[f.onde])], ...Object.entries(onde).map(([k, t]) => [t, falta.filter(f => f.onde === k)])].filter(x => x[1].length).map(([t, l]) => (t ? `<h3 class="fh">${t}</h3>` : "") + liF(l)).join("");
  const sim = souC ? "" : simCard(g), salto = (a, t) => `<button class="btn sm" data-salto="${a}">${t}</button>`;
  const saltos = fs.length ? [sim ? salto("simulado", "Simulado") : "", ex ? salto("prova", "Prova anterior") : "", falta.length && !souC ? salto("falta", "O que falta (" + falta.length + ")") : "", temTaf(g) ? `<a class="btn sm" href="#taf">Treino do TAF</a>` : ""].filter(Boolean).join("") : "";
  return `<div class="card"><a class="btn sm" href="#materiais">‹ Todos os concursos</a><h2 style="font-size:22px;margin:14px 0 4px">${esc(g.nome)}</h2><div class="muted">${souC ? "Uma ficha por matéria. O progresso e os erros são os mesmos quando você entra por um concurso." : esc(linhaProva(g))}</div>${g.nota ? fs.length ? `<details class="dob" ${aberto("nota-" + g.id)}><summary><strong>Regras e prazos desta prova</strong></summary><p style="margin:6px 0 0">${rico(g.nota)}</p></details>` : `<p style="margin:10px 0 0">${rico(g.nota)}</p>` : ""}${temGerador() && podeG(g) ? `<div class="row"><a class="btn main" href="#montar-${esc(g.id)}" style="width:100%">Criar cronograma automático</a></div>` : ""}${progressoHTML(g)}${saltos ? `<div class="row saltos">${saltos}</div>` : ""}</div>
  ${souC ? "" : estimaCard(g)}
  ${souC ? bloco("Todas as matérias", fs) : bloco("Matérias comuns", fs.filter(f => ehC(f.m))) + bloco("Só deste concurso", fs.filter(f => !ehC(f.m)))}
  ${sim}
  ${ex ? `<div class="card" data-alvo="prova"><h2 tabindex="-1">Prova anterior</h2>${ex}</div>` : ""}
  ${souC ? "" : falta.length ? `<div class="card" data-alvo="falta"><h2 tabindex="-1">O que ainda falta</h2><details ${aberto("falta-" + g.id)}><summary>${falta.length === 1 ? "Ver o item do edital" : "Ver os " + falta.length + " itens do edital"} sem ficha</summary>${faltaH}</details></div>` : !fs.length && g.solto ? `<div class="card"><p style="margin:0">Ainda sem matérias ligadas.</p></div>` : ""}
  <a class="btn" href="#materiais" style="width:100%">‹ Todos os concursos</a>`;
}
/* aba Sobre (no fim do Mais): o que é, objetivo, quem fez, como usar e dados. Texto aprovado por ele em 30/12/2026; mudar só com o sim dele. */
V.sobre = () => {
  app.innerHTML = `<div class="sobre"><div class="card" style="text-align:center"><img src="img/icone.svg" width="72" height="72" alt="" style="border-radius:16px"><h2 style="margin:10px 0 2px">Sobre o Ganbá</h2><p class="muted" style="margin:0">Remando até a posse</p></div>
  ${nomeCard()}
  <div class="card"><h2>O que é</h2><p>O Ganbá reúne fichas, mapas, quizzes, revisões espaçadas e caderno de erros para concursos, com matérias comuns que valem para vários editais.</p></div>
  <div class="card"><h2>Objetivo</h2><p>Ajudar quem estuda sozinho a saber o que estudar em cada dia, revisar na hora certa e chegar à prova sabendo onde ainda erra.</p></div>
  <div class="card"><h2>Quem fez</h2><p>O Ganbá foi criado pelo professor <b>Salatiel Sousa</b>, graduado em Letras - Língua Portuguesa pela Universidade Federal do Pará (UFPA) e especialista em Metodologia do Ensino da Língua Portuguesa pela Faculdade Famart.</p><p>Professor de Língua Portuguesa da rede pública no Pará, ele junta a experiência de sala de aula com o estudo para concursos para fazer um material claro, direto e pensado para quem estuda sozinho.</p></div>
  <div class="card"><h2>Como usar</h2><ol style="margin:4px 0 0;padding-left:20px;line-height:1.6"><li>Crie o cronograma automático no Início.</li><li>Leia a ficha no botão dourado.</li><li>Faça o quiz. O que errar vai para o Caderno de erros.</li><li>Volte todo dia para as Revisões e a Revanche.</li></ol></div>
  <div class="card"><h2>Seus dados</h2><p>Ficam só neste aparelho. Faça backup de vez em quando na aba Backup.</p><h2 style="margin-top:14px">Achou um erro?</h2><p>Use o Avisar erro na questão ou na ficha.</p></div>
  <div class="card"><p class="muted" style="margin:0">Material de estudo independente, sem vínculo com bancas ou órgãos públicos. Confira sempre o edital oficial.</p></div></div>`;
};
/* Desafio do nome (31/12, aprovado por ele): no Sobre, "Quer saber por que o nosso nome é Ganbá?". 10 questões sorteadas das matérias comuns, modo estudo,
   sessão avulsa (não vai para o caderno nem conta tentativa). Basta terminar as 10, sem nota mínima. Fica em D.nomeOk (vai no backup) e abre #historia. Igual na Central. */
const CADEADO = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
function nomeCard() {
  return D.nomeOk
    ? `<div class="card nmc"><div class="nmi">${evo(1, true)}</div><div><h2>Por que Ganbá?</h2><p class="muted">Desafio cumprido. A história está liberada.</p><div class="row"><a class="btn main" href="#historia">Ler a história</a></div></div></div>`
    : `<div class="card nmc"><div class="nmi tr">${CADEADO}</div><div><h2>Quer saber por que o nosso nome é Ganbá?</h2><p class="muted">Responda 10 questões das matérias comuns. Terminou, a história se abre.</p><div class="row"><button class="btn main" data-act="nomedesafio">Topar o desafio</button></div></div></div>`;
}
function comecaNome() {
  const comum = gruposTodos().find(x => x.tipo === "comum"), ids = new Set(comum ? fichasDe(comum).map(f => mid(f.m)) : []), pool = [];
  for (const q of LISTA) if (!q.ordemFixa && (!ids.size || ids.has(base(q.id)))) q.questoes.forEach((it, j) => { if (Array.isArray(it.o) && it.o.length > 1) pool.push({ ...it, qid: q.id, j, _k: q.id + ":" + j }); });
  if (!pool.length) return aviso("As questões ainda estão carregando. Tente de novo em instantes.");
  const s = sorteia(pool, Math.min(10, pool.length), {}), its = embaralha(s.length).map(i => s[i]);
  abre({ ...sessaoAvulsa("Desafio do nome", "estudo", its, "NOME"), nome: true, volta: ["#historia", "Ler a história"] });
}
V.historia = () => {
  if (!D.nomeOk) { location.hash = "#sobre"; return; }
  app.innerHTML = `<div class="sobre hist"><div class="card" style="text-align:center"><div class="hx">${evo(1)}</div><h2 style="margin:6px 0 2px">Por que Ganbá?</h2><p class="muted" style="margin:0">A história do nome</p></div>
  <div class="card"><h2>Do japonês</h2><p>Ganbá vem de <b>ganbatte</b>, palavra japonesa que se diz para quem está no meio de uma luta. Quer dizer algo como "força", "aguenta firme", "dá o seu melhor".</p><p>Aportuguesado e escrito com N, virou <b>Ganbá</b>. E sim, é um trocadilho com gambá.</p></div>
  <div class="card"><h2>O texugo</h2><p>O símbolo é um <b>texugo do mel</b>, bicho pequeno conhecido pela resistência.</p><p>Aqui ele usa chapéu de palha e rema numa canoa, bem do jeito do nosso rio. Quando vence, ganha a faixa.</p></div>
  <div class="card"><h2>Remando até a posse</h2><p>Por isso o lema do Ganbá: remando até a posse.</p></div>
  <div class="row" style="justify-content:center"><a class="btn" href="#sobre">‹ Voltar ao Sobre</a></div></div>`;
};
/* Como ler as fichas (#legenda): no lugar do documento 00 do Drive, sem o que era só dele (calendário, Gran, banco de ilustrações). Pedido dele em 30/12/2026; igual na Central. */
V.legenda = () => {
  app.innerHTML = `<div class="card lgd"><a class="btn sm" href="#materiais">‹ Materiais</a><h2 style="font-size:22px;margin:14px 0 4px">Como ler as fichas</h2><p class="muted" style="margin:0">As cores, os rótulos e os códigos que aparecem nas fichas, nos mapas e nos quizzes.</p></div>
  <div class="card lgd"><h2>Os materiais de cada matéria</h2><ul class="lgl"><li><b>Ficha:</b> o estudo completo, com contexto, explicação e exemplos. Abre aqui mesmo, no botão dourado Ler a ficha.</li><li><b>Mapa:</b> uma página em PDF, para revisar rápido ou imprimir.</li><li><b>Quiz:</b> questões no estilo da banca, cobrindo todas as seções. Dá para parar e continuar depois.</li><li><b>Flashcards:</b> cartões rápidos para lembrar o essencial.</li><li><b>Lei seca grifada:</b> só nas matérias de legislação. É o texto inteiro da lei, grifado nas cores da legenda.</li></ul></div>
  <div class="card lgd"><h2>A cor mostra o tipo de bloco</h2><p class="muted" style="margin:0 0 12px">Cada bloco da ficha tem uma cor e um rótulo. O rótulo é sempre escrito do mesmo jeito, então dá para entender mesmo com a ficha impressa em preto e branco.</p>
  ${[["ctx","CONTEXTO","Abre cada seção: o que é, para que serve e onde se encaixa. Também explica os casos difíceis."],["lei","LEI SECA","O texto da lei, igual ao original, entre aspas e em itálico."],["tra","TRADUÇÃO","O mesmo trecho da lei em linguagem simples. Vem sempre junto da lei seca."],["peg","PEGADINHA","Como a banca troca palavras para levar você ao erro."],["mac","MACETE","Um jeito fácil de lembrar, de preferência os macetes que já são conhecidos."],["num","PRAZOS E NÚMEROS","Prazos, idades, quóruns, percentuais e datas de leis."],["qst","QUESTÕES E CHECKLIST","No fim da ficha: as questões para resolver e o Consigo explicar sem olhar?, para você se avaliar."]].map(([c,k,t])=>`<div class="fbx k-${c}"><span class="lfk">${fico(c)}${k}</span><p>${t}</p></div>`).join("")}</div>
  <div class="card lgd"><h2>Os códigos</h2><div class="lgc">${[["NC02","Ficha das matérias comuns, que caem em vários concursos."],["NC02-S3","Seção 3 da ficha NC02."],["NC02-M","Mapa da ficha NC02."],["NC02-Q","Quiz da ficha NC02."],["MG01","Ficha só da Guarda Municipal de Marituba."],["FT01","Ficha de Fiscal e Tributário."],["LS-13022","Lei seca grifada, pelo número da lei."]].map(([c,t])=>`<p><b>${c}</b><span>${t}</span></p>`).join("")}</div></div>
  <div class="card lgd"><h2>Como estudar cada matéria</h2><ol class="lgl"><li>Leia a ficha.</li><li>Faça o quiz. O que você errar vai para o Caderno de erros, com o código da seção.</li><li>Revise quando o Ganbá chamar, com o mapa e os erros: as matérias voltam em Revisões e os erros, na Revanche. A data muda conforme o seu acerto.</li></ol></div>`;
};
V.backup = () => {
  app.innerHTML = `<div class="aviso"><strong>Importante:</strong> seu progresso fica salvo só neste navegador, neste aparelho. Se você limpar os dados do navegador, usar aba anônima ou trocar de celular, perde tudo. Baixe um backup de vez em quando.</div>
  <div class="card"><h2>Baixar backup</h2><p class="muted">Um arquivo .json com seu cronograma, revisões, onde você parou nas fichas, tentativas, caderno de erros, flashcards, quizzes em andamento e treinos do TAF.</p>
  <div class="row"><button class="btn main" data-act="baixar">Baixar backup</button></div></div>
  <div class="card"><h2>Restaurar backup</h2><p class="muted">Escolha um arquivo baixado antes. Ele substitui o progresso atual deste aparelho.</p>
  <label for="arq">Arquivo de backup</label><input id="arq" type="file" accept=".json,application/json"></div>
  <div class="card"><h2>Neste aparelho</h2><p class="muted">${D.tentativas.length} tentativa(s), ${D.erros.length} registro(s) no caderno, ${Object.keys(D.progresso).length} quiz(zes) em andamento, ${D.taf.registros.length} treino(s), ${D.crono ? Object.keys(D.crono.dias).length : 0} dia(s) no cronograma, ${D.estudos.length} assunto(s) em revisão espaçada.</p>
  <div class="row"><button class="btn sm perigo" data-act="zerar">Apagar meu progresso</button></div></div>`;
};


/* ---------- cronograma (do aparelho; pode começar de um modelo em cronogramas/) ---------- */
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"], DIAS3 = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const TIPOS = [["estudo", "Estudo"], ["simulado", "Simulado"], ["folga", "Folga"], ["prova", "Prova"]];
const LEIS = { "LS-13022": ["MG01", "leiseca"], "LS-036": ["MG02", "leiseca"], "LS-316": ["MG03", "leiseca2"], "LS-318": ["MG03", "leiseca"] };
const rico = x => esc(x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
const plano = x => String(x || "").replace(/\*\*/g, "");
/* as horas de um dia: h1 a h8 (cronograma antigo tem só h1 e h2). t1, t2... = quantas horas dura, quando passa de uma. Feitos usam as mesmas chaves */
const HS = [1, 2, 3, 4, 5, 6, 7, 8].map(n => "h" + n);
const partesDe = d => !d || d.tipo === "folga" || d.tipo === "prova" ? [] : HS.filter(k => d[k]);
const algumFeito = f => !!f && HS.some(k => f[k]);
const dura = (d, k) => +d["t" + k.slice(1)] || 1;
const horasDe = (d, ks = partesDe(d)) => ks.reduce((a, k) => a + dura(d, k), 0);
const nomeHora = (d, k) => { let a = 1; for (const x of partesDe(d)) { if (x === k) break; a += dura(d, x); } const b = a + dura(d, k) - 1; return b > a ? `${a}ª a ${b}ª hora` : a + "ª hora"; };
const curtoH = x => plano(x).replace(/ \([^()]*;[^()]*\)/g, "").replace(". Ainda sem ficha aqui, use outro material", "").replace(". Faça as questões em Revisões e releia o que errar", ""); // na aba Cronograma, dia longo sem os detalhes
const emHoras = n => n + (n === 1 ? " hora" : " horas");
const semKey = d => d.semana !== undefined && d.semana !== null && d.semana !== "" ? "s" + d.semana : "w" + addD(d.data, -parseD(d.data).getDay());
const semNome = (d) => d.semana !== undefined && d.semana !== null && d.semana !== "" ? "Semana " + esc(d.semana) : "Semana de " + br(addD(d.data, -parseD(d.data).getDay())).slice(0, 5);
let diaSel = null, editDia = null;
/* nome da matéria com a preposição (campo `de` do fichas.json): "Ler ficha de Português", "Fazer quiz da Constituição". Sem ele, o botão mostra só o código */
const deF = c => (FICHAS.find(x => x && x.id === c) || {}).de || "";
/* seções citadas no texto: [1,2,3,4] vira "S1 a S4", [4,5] vira "S4 e S5" */
const secTxt = l => { const a = [...new Set(l)].sort((x, y) => x - y), n = a.length; return !n ? "" : n === 1 ? "S" + a[0] : n > 2 && a[n - 1] - a[0] === n - 1 ? `S${a[0]} a S${a[n - 1]}` : a.slice(0, -1).map(x => "S" + x).join(", ") + " e S" + a[n - 1]; };
function linksDe(txt, refs) {
  const t = plano(txt), out = new Map();
  const mat = (c, k, nome) => { const m = MAT.find(x => String(x.codigo).toUpperCase() === c); if (m && url(m[k])) out.set(nome, [m[k], nome, "", true]); };
  const quiz = id => { const q = LISTA.find(x => x.id.toUpperCase() === id.toUpperCase()); if (q) out.set(q.id, ["#quiz-" + q.id.toLowerCase(), q.ordemFixa ? q.titulo.split(" - ")[0] : deF(base(q.id)) ? ["Fazer quiz " + deF(base(q.id)), q.id] : "Quiz " + q.id, "main ", false]); };
  /* ficha que abre aqui: com seções no texto, vai direto à primeira delas, a não ser que a pessoa tenha parado de ler no meio desse trecho */
  const cita = {}, cods = [...t.toUpperCase().matchAll(/\b(?:NC|MG|FT|LS-)\d+/g)];
  cods.forEach((m, i) => { for (const [, a, b] of t.slice(m.index + m[0].length, cods[i + 1]?.index).matchAll(/\bS(\d+)[ab]?(?: a S(\d+))?/gi)) for (let k = +a; k <= Math.min(+(b || a), 60); k++) (cita[m[0]] ??= []).push(k); });
  const ler = c => {
    const m = matPor(c); if (!arqFicha(m)) return mat(c, "ficha", "Ficha " + c);
    const x = cita[c] || [], a = Math.min(...x), l = D.leituras[c], p = l && !l.fim && /^s\d+$/.test(l.s || "") ? +l.s.slice(1) : 0;
    out.set("ler " + c, [linkFicha(c, x.length && a > 1 && !x.includes(p) ? "s" + a : ""), deF(c) ? ["Ler ficha " + deF(c), c + (x.length ? " · " + secTxt(x) : "")] : "Ler ficha " + c, "ler ", false]);
  };
  for (const { 1: c, 2: suf } of t.toUpperCase().matchAll(/\b((?:NC|MG|FT)\d+)(?:-([A-Z]\d*))?/g)) {
    if (!suf || suf[0] === "S") ler(c);
    else if (suf[0] === "M") mat(c, "mapa" + suf.slice(1), "Mapa " + c + (suf.slice(1) ? " " + suf.slice(1) : ""));
    else if (suf[0] === "Q") quiz(c + "-" + suf);
  }
  for (const [l] of t.toUpperCase().matchAll(/LS-\d+/g)) if (LEIS[l]) mat(...LEIS[l], "Lei seca " + l);
  for (const id of refs || []) {
    const [k, a, b] = String(id).split(":");
    if (k === "sec") out.set(id, `<button class="btn main sm" data-qsec="${esc(a + "|" + b)}">Fazer as questões</button>`);
    else if (k === "rev") out.set(id, ["#revisoes", "Abrir Revisões", "main ", false]);
    else if (k === "sim") out.set(id, ["#materiais-" + a, "Abrir simulado", "main ", false]);
    else quiz(id);
  }
  if (/caderno de erros|quiz de erros|cada erro/i.test(t)) out.set("erros", ["#erros", "Caderno de erros", "", false]);
  return [...out.values()].map(v => typeof v === "string" ? v : (([h, n, c, ext]) => `<a class="btn ${c}sm${Array.isArray(n) ? " duo" : ""}" href="${esc(h)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${Array.isArray(n) ? `<span>${esc(n[0])}</span> <small>${esc(n[1])}</small>` : esc(n)}</a>`)(v)).join("");
}
function escolhaCrono(titulo) {
  return `<div class="card dia"><h2>${titulo}</h2>${temGerador() ? `<p>Responda quatro perguntas e receba o que estudar em cada dia, com fichas, quizzes e revisões. Serve para um ou mais concursos daqui e para as matérias comuns.</p>
  <div class="row"><a class="btn main" href="#montar">Criar cronograma automático</a></div>
  <p class="muted" style="margin:14px 0 0">Outras formas de começar:</p>` : `<p>Monte seu cronograma dia a dia: o que estudar em cada hora do dia e um botão <b>Feito</b> para marcar. Fica salvo só no seu aparelho.</p>`}
  <div class="row">${CRONOS.map(c => `<button class="btn sm" data-modelo="${esc(c.id)}">${esc(c.titulo)}</button>`).join("")}<button class="btn sm" data-act="crono-zero">Montar do zero</button></div></div>`;
}
/* cronograma novo no lugar do antigo: os dias que já passaram e os que têm Feito ficam guardados (hist), para o mapa de constância não perder nada */
function comHist(novos) {
  const C = D.crono, h = hoje(), dias = { ...novos }, feitos = {};
  if (C) for (const [k, d] of Object.entries(C.dias)) { const f = C.feitos[k], m = algumFeito(f); if (!d || !(k < h || m) || (k >= h && dias[k] && dias[k].tipo === "prova")) continue; dias[k] = { ...d, hist: true }; if (m) feitos[k] = f; }
  return { dias, feitos };
}
const levaObj = (o = D.crono && D.crono.objetivo) => limpaObj(o) ? { objetivo: limpaObj(o) } : {};
const temFeito = () => !!D.crono && Object.values(D.crono.feitos).some(algumFeito);
/* cronograma novo salvo: sempre volta para o Início. Se o aparelho não deixou salvar, o anterior continua e a pessoa fica na mesma tela */
function trocaCrono(novo, msg) {
  const antes = D.crono; D.crono = novo; if (!salva()) { D.crono = antes; return; }
  diaSel = null; editDia = null; mapaPg = null; rioX = null; G = null;
  if (view === "inicio") { render(); scrollTo({ top: 0 }); } else location.hash = "#inicio";
  aviso(msg);
}
async function aplicaModelo(id) {
  const c = CRONOS.find(x => x.id === id); if (!c) return;
  if (D.crono && Object.keys(D.crono.dias).length && !confirm("Trocar o seu cronograma por este modelo, de hoje em diante? O que você já marcou como Feito continua no mapa de constância.")) return;
  try {
    const m = await jget(/\//.test(c.arquivo) ? c.arquivo : "cronogramas/" + c.arquivo), dias = {};
    for (const d of m.dias || []) if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.data)) dias[d.data] = { ...d };
    const lidos = [...jaFeito()]; trocaCrono({ modelo: id, ...comHist(dias), ...(lidos.length ? { auto: { lidos } } : {}), ...levaObj() }, "Cronograma salvo. Você pode editar qualquer dia na aba Cronograma.");
  } catch (e) { aviso("Não consegui carregar o modelo. Tente de novo."); }
}
function vizinhos(dias, id) { let a = "", b = ""; for (const x of dias) { if (x < id) a = x; else if (x > id && !b) b = x; } return [a, b]; }
/* nomes da história (iguais aos da Central, 27/12), só na tela: semana = arco, amanhã = Próximo capítulo, dia da prova = Batalha final. O nome comum vai junto, em letra miúda.
   O arco sai do campo tema: vale a matéria de ARCOS que aparece primeiro nele; sem nenhuma, "Arco" + número da semana. Nos 7 dias antes de uma prova do cronograma, Arco final. Matéria nova: uma linha aqui. */
const ARCOS = [[/13\.022/, "da Guarda"], [/\brju\b/, "de Marituba"], [/constitui/, "da Constituição"], [/direito penal/, "Penal"], [/processo penal/, "do Processo Penal"], [/estatutos/, "dos Estatutos"], [/matematica/, "da Matemática"], [/portugues/, "do Português"], [/informatica/, "da Informática"], [/administra/, "da Administração"], [/licita/, "das Licitações"], [/tribut/, "dos Tributos"], [/lgpd|dados/, "dos Dados"], [/revisao/, "da Revisão"]];
const semAc = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function arcoDe(d) {
  const pv = D.crono ? Object.values(D.crono.dias).filter(x => x && x.tipo === "prova" && !x.meta && x.data > d.data).map(x => x.data).sort()[0] : null;
  if (pv && Math.round((parseD(pv) - parseD(d.data)) / 864e5) <= 7) return "Arco final";
  const t = semAc(d.tema), l = ARCOS.map(([r, n]) => [t.search(r), n]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]);
  return l[0] ? "Arco " + l[0][1] : d.semana !== undefined && d.semana !== null && d.semana !== "" ? "Arco " + d.semana : "Arco da semana";
}
/* o que vem amanhã, em uma linha, embaixo do estudo de hoje */
function proxCard(h) {
  const a = addD(h, 1), d = diaDo(a); if (!d) return "";
  const fim = d.tipo === "prova", t = fim ? "dia da prova" : d.tipo === "folga" ? "folga" : d.tema || "estudo";
  return `<button type="button" class="prox" data-dia="${esc(a)}" data-sobe="1"><span><b>${fim ? "Batalha final" : "Próximo capítulo"}</b><span class="nc">Amanhã, ${br(a).slice(0, 5)}: ${esc(t)}</span></span><i aria-hidden="true">›</i></button>`;
}
function estudoCard() {
  const C = D.crono; if (!C) return temGerador() ? "" : escolhaCrono("Cronograma de estudos"); // no Início, o destaque do topo já convida
  const dias = Object.keys(C.dias).sort(), h = hoje();
  if (!dias.length) return `<div class="card dia"><div class="dtop"><h2>Estudo de hoje</h2></div><p class="muted">Seu cronograma está vazio.</p><div class="row"><a class="btn main sm" href="#cronograma">Montar cronograma</a></div></div>`;
  if (!diaSel && h > dias[dias.length - 1]) return `<div class="card"><h2>Cronograma</h2><p class="muted">Seu cronograma terminou em ${br(dias[dias.length - 1])}.</p><div class="row">${temGerador() ? `<a class="btn main sm" href="#montar">Criar cronograma automático</a>` : ""}<a class="btn sm" href="#cronograma">Editar cronograma</a></div></div>`;
  let id = diaSel || h; if (id < dias[0]) id = dias[0];
  const d = C.dias[id], f = C.feitos[id] || {}, ehHoje = id === h, nd = DIAS[parseD(id).getDay()];
  const [ant, prox] = vizinhos(dias, id);
  const ref = d || { data: id }, sem = dias.map(x => C.dias[x]).filter(x => semKey(x) === semKey(ref));
  const ps = partesDe(d);
  const parte = k => { const ok = !!f[k], n = ps.length === 1 ? (d.tipo === "simulado" ? "Simulado" : "Estudo") : nomeHora(d, k);
    return `<div class="parte ${ok ? "feita" : ""}"><h3>${n}${matsNo(d[k]).map(x => icone(x, 1)).join("")}</h3><p>${rico(d[k])}</p><div class="row links">${linksDe(d[k], d["refs" + k.slice(1)])}</div><button class="btn feito ${ok ? "" : "main"}" data-feito="${esc(id)}|${k}" aria-pressed="${ok}">${ok ? "✓ Feito (toque para desfazer)" : "Feito"}</button></div>`; };
  return `<div class="card dia"><div class="dtop"><h2>${d && d.tipo === "prova" ? `Batalha final <span class="nc">${ehHoje ? "é hoje, dia da prova" : "dia da prova"}</span>` : id === addD(h, 1) ? `Próximo capítulo <span class="nc">estudo de amanhã</span>` : ehHoje ? "Estudo de hoje" : "Estudo de " + nd}</h2><button class="btn seta" data-dia="${esc(ant)}" aria-label="Dia anterior" ${ant ? "" : "disabled"}>‹</button><button class="btn seta" data-dia="${esc(prox)}" aria-label="Próximo dia" ${prox ? "" : "disabled"}>›</button></div>
  <div class="muted">${nd[0].toUpperCase() + nd.slice(1)}, ${br(id).slice(0, 5)}${ehHoje ? "" : ` · <button class="btn sm" data-dia="${h}">Voltar para hoje</button>`}</div>${d && (d.semana || d.tema) ? `<p class="arco"><b>${esc(arcoDe(d))}</b><span class="nc">${semNome(d)}${d.tema ? ": " + esc(d.tema) : ""}</span></p>` : ""}
  <div class="dsem">${sem.map(x => { const p = partesDe(x), g = C.feitos[x.data] || {}; return `<button data-dia="${esc(x.data)}" class="${x.data === h ? "hj" : ""}" aria-pressed="${x.data === id}" aria-label="${DIAS[parseD(x.data).getDay()]}, ${br(x.data).slice(0, 5)}: ${p.length ? p.filter(k => g[k]).length + " de " + p.length + " feito" : x.tipo === "prova" ? "prova" : "folga"}">${DIAS3[parseD(x.data).getDay()]}<b>${br(x.data).slice(0, 2)}</b>${p.length > 3 ? `<span class="dbar"><i style="width:${Math.round(p.filter(k => g[k]).length / p.length * 100)}%"></i></span>` : `<span class="dots">${p.map(k => `<i class="${g[k] ? "on" : ""}"></i>`).join("")}</span>`}</button>`; }).join("")}</div>
  ${!d ? `<p>Nada previsto para este dia.</p>` : ps.length ? `<div class="partes">${ps.map(parte).join("")}</div>${d.nota ? `<p class="muted" style="margin-bottom:0">${rico(d.nota)}</p>` : ""}`
    : `<div class="parte"><p>${rico(d.h1)}</p>${d.nota || d.tipo === "folga" ? `<p class="muted" style="font-size:14px;margin-top:4px">${rico(d.nota || "Nada para marcar neste dia.")}</p>` : ""}</div>`}
  <div class="row"><button class="btn sm" data-cedit="${d ? esc(id) : "novo|" + esc(id)}">${d ? "Editar este dia" : "Adicionar este dia"}</button><a class="btn sm" href="#cronograma">Ver cronograma</a></div>${ehHoje ? proxCard(h) : ""}</div>`;
}
const campoHora = (n, x) => `<label for="c_h${n}">${n}ª hora${n > 1 ? " (opcional)" : ""}</label><textarea id="c_h${n}" ${n > 1 ? "" : "required "}placeholder="${n % 2 ? "Ex.: Ler a ficha MG04 e o mapa MG04-M" : "Ex.: Fazer o quiz MG04-Q"}">${esc(x || "")}</textarea>`;
V.cronograma = () => {
  const C = D.crono; if (!C) { app.innerHTML = escolhaCrono("Monte seu cronograma"); return; }
  const dias = Object.keys(C.dias).sort(), h = hoje();
  let partes = 0, feitas = 0;
  for (const x of dias) { const p = partesDe(C.dias[x]); partes += horasDe(C.dias[x]); feitas += horasDe(C.dias[x], p.filter(k => (C.feitos[x] || {})[k])); }
  const grupos = []; for (const x of dias) { const d = C.dias[x], k = semKey(d); if (!grupos.length || grupos[grupos.length - 1].k !== k) grupos.push({ k, dias: [] }); grupos[grupos.length - 1].dias.push(d); }
  const aberta = (grupos.find(g => g.dias.some(d => d.data >= h)) || grupos[grupos.length - 1] || {}).k;
  const ed = editDia && editDia !== "novo" && !editDia.startsWith("novo|") ? C.dias[editDia] : null;
  const ult = dias.length ? C.dias[dias[dias.length - 1]] : null;
  const v = ed || { data: editDia && editDia.startsWith("novo|") ? editDia.slice(5) : ult ? addD(ult.data, 1) : h, tipo: "estudo", tema: ult?.tema || "", semana: ult?.semana ?? "" };
  app.innerHTML = `<div class="card"><h2>Meu cronograma</h2><p class="muted">${plural(dias.length, "dia", "dias")} · ${feitas} de ${emHoras(partes)} ${partes === 1 ? "feita" : "feitas"}${dias.length ? " · de " + br(dias[0]) + " a " + br(dias[dias.length - 1]) : ""}</p>${temGerador() ? `<div class="row" style="margin:0 0 14px"><a class="btn main" href="#montar" style="width:100%">Criar cronograma automático</a></div>` : ""}${dias.length && (C.objetivo || Object.values(C.dias).some(d => d.meta) || !Object.values(C.dias).some(d => d.tipo === "prova" && d.data >= h)) ? `<div class="objc">${objEdit ? objForm() : `<span class="grow">${C.objetivo ? `Objetivo: <strong>${esc(C.objetivo)}</strong>` : "Sua meta ainda não tem nome"}</span><button type="button" class="btn sm" data-obj="edita">${C.objetivo ? "Mudar" : "Escrever"}</button>`}</div>` : ""}
  ${grupos.map(g => { const p0 = g.dias[0], np = g.dias.reduce((a, d) => a + horasDe(d), 0), nf = g.dias.reduce((a, d) => a + horasDe(d, partesDe(d).filter(k => (C.feitos[d.data] || {})[k])), 0);
    return `<details class="item" ${g.k === aberta ? "open" : ""}><summary><strong>${semNome(p0)}</strong>${p0.tema ? ": " + esc(p0.tema) : ""} <span class="pill ${np && nf === np ? "ok" : "n"}">${nf}/${np} h</span></summary>
    ${g.dias.map(d => { const p = partesDe(d), fe = C.feitos[d.data] || {}; return `<div class="cdia ${d.data === h ? "hj" : ""}"><div class="grow"><b>${DIAS3[parseD(d.data).getDay()]} ${br(d.data).slice(0, 5)}</b> ${d.tipo && d.tipo !== "estudo" ? `<span class="pill ch">${esc(d.tipo)}</span>` : ""} ${p.length ? `<span class="pill ${p.every(k => fe[k]) ? "ok" : "n"}">${horasDe(d, p.filter(k => fe[k]))}/${horasDe(d)} h</span>` : ""}
      <div class="txt">${p.length > 1 ? p.map(k => `<b>${nomeHora(d, k)}:</b> ${esc(p.length > 2 ? curtoH(d[k]) : plano(d[k]))}`).join("<br>") : esc(plano(d.h1))}</div></div><button class="btn sm" data-cedit="${esc(d.data)}">Editar</button><button class="btn sm" data-cdel="${esc(d.data)}" aria-label="Apagar dia ${br(d.data)}">✕</button></div>`; }).join("")}</details>`; }).join("") || `<p class="muted">Nenhum dia ainda. Use o formulário abaixo.</p>`}</div>
  <div class="card" id="fcard"><h2>${ed ? "Editar dia " + br(ed.data) : "Adicionar dia"}</h2><form id="fcrono">
  <div class="f2"><div><label for="c_data">Data</label><input id="c_data" type="date" required value="${esc(v.data)}"></div>
  <div><label for="c_tipo">Tipo</label><select id="c_tipo">${TIPOS.map(([k, n]) => `<option value="${k}" ${k === (v.tipo || "estudo") ? "selected" : ""}>${n}</option>`).join("")}</select></div>
  <div><label for="c_tema">Tema da semana</label><input id="c_tema" value="${esc(v.tema || "")}" placeholder="Ex.: Direito Penal"></div>
  <div><label for="c_sem">Nº da semana (opcional)</label><input id="c_sem" type="number" inputmode="numeric" min="1" value="${esc(v.semana ?? "")}"></div></div>
  <div id="c_hs">${HS.slice(0, Math.max(2, HS.findLastIndex(k => v[k]) + 1)).map((k, i) => campoHora(i + 1, v[k])).join("")}</div><button type="button" class="btn sm" data-act="mais-hora" style="margin-top:8px" ${v.h8 ? "hidden" : ""}>Mais uma hora</button>
  <label for="c_nota">Observação (opcional)</label><input id="c_nota" value="${esc(v.nota || "")}">
  <div class="row"><button class="btn main">${ed ? "Salvar alterações" : "Adicionar dia"}</button>${editDia ? `<button type="button" class="btn" data-act="crono-cancela">Cancelar</button>` : ""}</div></form>
  <p class="muted">Escreva códigos como <b>MG01</b>, <b>NC02-M</b> ou <b>MG01-Q</b> e o app cria os botões da ficha, do mapa e do quiz. Cada hora tem o seu botão Feito. Folga e prova não têm o que marcar.</p></div>
  <div class="card"><h2>Recomeçar</h2>${temGerador() ? `<p class="muted">Atrasou ou mudou de plano? Toque em Criar cronograma automático, no topo desta página. O que você marcou como feito e os quizzes que terminou ficam de fora.</p>` : ""}${CRONOS.length ? `<p class="muted" style="margin-top:14px">Trocar pelo modelo, de hoje em diante (o que você já marcou continua no mapa):</p><div class="row">${CRONOS.map(c => `<button class="btn sm" data-modelo="${esc(c.id)}">${esc(c.titulo)}</button>`).join("")}</div>` : ""}
  <div class="row"><button class="btn sm perigo" data-act="crono-apaga">Apagar meu cronograma</button></div></div>`;
};


/* ---------- montar cronograma (a conta fica em js/plano.js; seções de cada ficha em fichas.json) ----------
   As opções saem de grupos.json: concurso novo com fichas ligadas aparece sozinho. #montar-<id do grupo> já abre com ele escolhido. */
let G = null;
const SEM7 = [1, 2, 3, 4, 5, 6, 0];
/* destaque do Início, logo abaixo da capa, com ou sem cronograma salvo */
function montarTopo() {
  return temGerador() ? `<a class="montop" href="#montar"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 21H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2.5M8 3v4M16 3v4M3 10h11"/><path d="M17.5 12.2l1.3 3.5 3.5 1.3-3.5 1.3-1.3 3.5-1.3-3.5-3.5-1.3 3.5-1.3z" fill="currentColor" stroke-width="1.2"/></svg><span><b>Criar cronograma automático</b><small>Escolha o que estudar e os seus dias. O site monta tudo para você.</small></span><i aria-hidden="true">›</i></a>` : "";
}
const temGerador = () => !!(window.PLANO && GRUPOS.length && MAT.length);
const grupoPor = id => GRUPOS.find(g => g.id === id);
const cargoDe = g => lista(g && g.cargos).find(c => c.id === G.cargos[g.id]) || lista(g && g.cargos)[0];
/* os concursos marcados, da prova mais próxima para a mais distante; sem data de prova (matérias comuns), no fim */
const escolhidos = () => [...G.gs].map(grupoPor).filter(g => g && podeG(g)).sort((a, b) => { const x = (provaG(a) || {}).data || "9", y = (provaG(b) || {}).data || "9"; return x < y ? -1 : x > y ? 1 : 0; });
const nomeC = g => g.tipo === "comum" ? "Matérias comuns" : g.curto || g.nome;
const provaG = g => { const c = provaDe(g); return g.tipo !== "comum" && c.data ? { data: c.data, nome: g.nome, curto: g.curto } : null; };
const podeG = g => fichasDe(g).length > 0 && !(provaG(g) && diasAte(provaG(g).data) <= 0);
/* o que a pessoa já estudou: partes com Feito, quizzes terminados e matérias registradas em Revisões */
function jaFeito() {
  const out = new Set(lista(D.crono && D.crono.auto && D.crono.auto.lidos)), ler = leituras(), com = new Set();
  if (D.crono) for (const d of Object.values(D.crono.dias)) for (const k of HS) if ((D.crono.feitos[d.data] || {})[k]) lista(d["i" + k.slice(1)]).forEach(x => out.add(x));
  for (const t of D.tentativas) {
    if (t.recorte && t.materia) { out.add(t.materia + "-REC"); com.add(t.materia); }
    if (t.simulado || t.revisao || !QUIZ[t.quiz] || QUIZ[t.quiz].ordemFixa) continue;
    out.add(t.quiz); com.add(base(t.quiz)); for (const s of Object.keys(t.secoes || {})) out.add(s);
  }
  for (const m of MAT) { const c = mid(m), l = ler[c]; if (l && l.t && l.f === l.t || (D.estudos.some(e => e.id === c) && !com.has(c))) { secoesDe(c).forEach(s => out.add(c + "-" + s.id)); if (!com.has(c) && D.estudos.some(e => e.id === c)) { LISTA.filter(q => base(q.id) === c).forEach(q => out.add(q.id)); out.add(c + "-REC"); } } }
  return out;
}
/* seções da ficha: fichas.json; sem cadastro, as seções que aparecem nos quizzes dela */
function secoesDe(c) {
  const f = FICHAS.find(x => x && x.id === c); if (f && lista(f.secoes).length) return f.secoes;
  const s = [...new Set(LISTA.filter(q => base(q.id) === c && !q.ordemFixa).flatMap(q => q.questoes.map(x => x.s || "")))].filter(x => /-S\d+$/.test(x)).map(x => x.split("-")[1]).sort((a, b) => a.slice(1) - b.slice(1));
  return s.length ? s.map(id => ({ id, t: "seção " + id.slice(1), p: 800 })) : [{ id: "S1", t: "ficha inteira", p: 1800 }];
}
const nomeF = c => (FICHAS.find(x => x && x.id === c) || {}).n || nomeMat(c).split(/[:(]/)[0].trim();
function pesosDe(g) {
  const w = {}; if (g.simulado) for (const b of lista(g.simulado.blocos)) for (const d of lista(b.de)) { const f = lista(d.f).filter(matPor); f.forEach(c => { w[c] = (w[c] || 0) + (d.n ?? b.n) * (b.pts || 1) / f.length; }); }
  const v = Object.values(w); return c => w[c] ?? (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 1);
}
function fichasG(g, mais) {
  const cg = cargoDe(g), feitos = new Set([...jaFeito(), ...lista(mais && [...mais])]), cai = filtroSec(g), peso = pesosDe(g), h = hoje(), ordem = lista(g.ordem);
  const l = fichasDe(g).filter(x => !(cg && lista(cg.fora).includes(mid(x.m))));
  if (ordem.length) l.sort((a, b) => (ordem.indexOf(mid(a.m)) + 1 || 99) - (ordem.indexOf(mid(b.m)) + 1 || 99));
  return l.map(({ m }) => {
    const c = mid(m), so = cg && cg.secoes && lista(cg.secoes[c]), dados = FICHAS.find(x => x && x.id === c) || {}, tudo = secoesDe(c);
    const secoes = tudo.filter(s => cai(c + "-" + s.id) && !(so && so.length && !so.includes(s.id)));
    const quizzes = LISTA.filter(q => base(q.id) === c && !q.ordemFixa).map(q => { const secs = {}; q.questoes.forEach(x => { const s = String(x.s || "").split("-")[1]; if (s) secs[s] = (secs[s] || 0) + 1; }); return { id: q.id, n: q.questoes.length, secs, desde: q.desde > h ? q.desde : "" }; });
    const mapas = Object.keys(m).filter(k => /^mapa\d*$/.test(k) && url(m[k])).sort().map(k => ({ cod: c + "-M" + k.slice(4), secs: dados.mapas && dados.mapas[k] || null, desde: m[k + "_desde"] > h ? m[k + "_desde"] : "" }));
    const leis = Object.keys(LEIS).filter(k => LEIS[k][0] === c && url(m[LEIS[k][1]]));
    const f = { id: c, n: nomeF(c), titulo: m.titulo, w: peso(c), secoes, parcial: secoes.length < tudo.length, quizzes, mapas, leis, feitos, jaRev: D.estudos.some(e => e.id === c) };
    const un = PLANO.unidades(f), visto = secoes.filter(s => feitos.has(c + "-" + s.id)).length;
    f.sabida = !un.length || (visto === secoes.length && !un.some(u => u.k === "ler")); f.resta = un.length; f.comecou = visto > 0 && un.length > 0;
    f.marcada = G.mats[c] ?? un.length > 0;
    return f;
  });
}
const limpaHoras = x => Math.max(1, Math.min(8, Math.round(+String(x).replace(",", ".")) || 1));
/* G.auto: a lista ainda está com a escolha que veio pronta; o primeiro toque troca em vez de somar */
function iniciaG(gid) {
  const a = D.crono && D.crono.auto, ok = id => { const g = grupoPor(id); return !!g && podeG(g); };
  const antes = a ? (lista(a.grupos).length ? a.grupos : [a.grupo]).filter(ok) : [], pronta = (GRUPOS.find(g => g.tipo === "comum" && podeG(g)) || GRUPOS.find(podeG) || {}).id;
  G = { gs: new Set(ok(gid) ? [gid] : antes.length ? antes : pronta ? [pronta] : []), auto: !ok(gid) && !antes.length, cargos: { ...(a && a.cargo ? { [a.grupo]: a.cargo } : {}), ...(a && a.cargos) }, ini: hoje(), fim: a && (a.meta || a.fim) > hoje() ? a.meta || a.fim : "", dias: new Set(a && lista(a.dias).length ? a.dias : [1, 2, 3, 4, 5]), p: a ? limpaHoras(a.partes) : 1, mats: {}, plano: null, erro: "", abre: false, obj: (D.crono && D.crono.objetivo) || "" };
}
const nomeFalta = f => f.t.replace(/^Cargo \d+: /, "").replace(/^./, c => c.toUpperCase()) + (/^Complemento/.test(f.t) && f.obs ? ": " + f.obs : "");
const faltaG = g => faltaDe(g).filter(f => !f.cargo || f.cargo === (cargoDe(g) || {}).id);
const semData = () => escolhidos().some(g => !provaG(g)); // só aí a pessoa pode pôr uma data-limite própria
/* Um concurso por vez, na ordem das provas: o que o primeiro já leu entra no segundo como feito, então matéria comum não repete e só vêm as seções a mais.
   Devolve { erro } ou { dias, segs: [{ g, pv, fs, resumo, solo, erro }], resumo }. Dias que já têm Feito ficam como estão. */
function calcula(ops) {
  const gs = escolhidos(), dias = {}, segs = [], lidos = new Set(), vistas = new Set(), pula = new Set(); if (!gs.length) return { erro: "nada" };
  if (D.crono) for (const [k, f] of Object.entries(D.crono.feitos)) if (algumFeito(f)) pula.add(k);
  let ini = G.ini, revs = D.estudos.filter(e => gs.some(g => fichasDe(g).some(f => mid(f.m) === e.id))).flatMap(e => feitasDe(e).length ? [{ n: nomeF(e.id), r: "", d: proxDe(e).d }] : REV.filter(([k]) => !e[k]).map(([k, n, r]) => ({ n: nomeF(e.id), r, d: addD(e.data, n) }))).filter(r => r.d >= G.ini);
  const dFim = ops && "fim" in ops ? ops.fim : G.fim, corta = !semData() && dFim; // só concurso com prova: a data de fim é o último dia de matéria nova
  for (const g of gs) {
    const pv = provaG(g) || (dFim ? { data: dFim, nome: g.nome, meta: true } : null), sims = [], fs = fichasG(g, lidos);
    fs.forEach(f => { if (vistas.has(f.id)) f.jaRev = true; });
    for (const x of lista(g.extras)) if (x.quiz && QUIZ[x.quiz]) sims.push({ t: "Prova anterior", x: x.t + ", no modo prova", ref: x.quiz, min: QUIZ[x.quiz].questoes.length * (+QUIZ[x.quiz].minq || MINQ) });
    if (simDe(g)) { const s = planoSim(g); if (s.n >= 20) sims.push({ t: "Simulado sorteado", x: `${s.n} questões em ${horas(s.n * s.minq)}. Se precisar parar, ele continua de onde você saiu`, ref: "sim:" + g.id, min: s.n * s.minq }); }
    const cfg = { inicio: ini, dias: [...G.dias], partes: G.p, prova: pv, ...(corta && pv && corta < addD(pv.data, -1) ? { limite: corta } : {}), pula, revs, falta: faltaG(g).map(f => ({ t: nomeFalta(f), vezes: f.vezes })), simulados: sims, ...ops };
    const r = PLANO.gera({ ...cfg, fichas: fs }), s = { g, pv, fs, ini, antes: new Set(lidos) }; segs.push(s);
    if (r.erro) { s.erro = r.erro; if (pv) { const o = dias[pv.data]; dias[pv.data] = o && o.tipo === "prova" ? { ...o, h1: o.h1 + " e " + pv.nome, curto: [o.curto, pv.curto].filter(Boolean).join(" e ") } : { data: pv.data, tipo: "prova", tema: pv.meta ? "Data da sua meta" : "Dia da prova", h1: `**${pv.meta ? "Meta" : "Prova"}:** ${pv.nome}`, ...(pv.curto ? { curto: pv.curto } : {}), ...(pv.meta ? { meta: true } : {}) }; } }
    else {
      s.resumo = r.resumo; Object.assign(dias, r.dias); revs = r.resumo.revs;
      if (lidos.size) { const x = PLANO.gera({ ...cfg, revs: [], fichas: fichasG(g) }); if (!x.erro) s.solo = x.resumo; }
      for (const d of Object.values(r.dias)) for (const it of HS.flatMap(k => lista(d["i" + k.slice(1)]))) { lidos.add(it); if (/-(Q\d*|REC)$/.test(it)) vistas.add(base(it)); }
      s.dias = Object.keys(r.dias).length - (pv ? 1 : 0);
    }
    const fim = pv ? pv.data : s.resumo ? s.resumo.fim : ini; if (addD(fim, 1) > ini) ini = addD(fim, 1);
  }
  const bons = segs.filter(s => s.resumo); if (!bons.length) return { erro: segs[0].erro };
  const ds = Object.keys(dias).sort(), ult = bons[bons.length - 1].resumo;
  return { dias, segs, resumo: gs.length === 1 ? ult : { inicio: bons[0].resumo.inicio, fim: ds[ds.length - 1], cabe: bons.length === segs.length && bons.every(s => s.resumo.cabe) } };
}
const ERROS_G = {
  nada: "Marque pelo menos um concurso ou as matérias comuns.",
  dias: "Marque pelo menos um dia da semana.",
  vazio: "Você já estudou todas as matérias desta lista. Para rever alguma, marque em Escolher as matérias.",
  semdia: "Nenhum dos dias que você marcou cai antes da prova ou da data-limite. Marque outros dias da semana.",
  prova: "O começo precisa ser antes do dia da prova."
};
/* o que dizer sobre a data de fim assim que ela muda: { t: texto, bt: [data, rótulo do botão], trava, leve }. Só trava o que não dá para montar */
function avisoFim() {
  const gs = escolhidos(), ps = gs.map(provaG).filter(Boolean), f = G.fim, u = ps[ps.length - 1]; if (!f || !gs.length) return null;
  const nome = p => p.curto || p.nome, com = p => `${nome(p)} (${br(p.data)})`, vesp = p => addD(p.data, -1);
  if (semData()) {
    if (f <= G.ini) return { trava: 1, t: "A data de fim precisa ser depois do começo." };
    return u && f <= u.data ? { trava: 1, t: `Com as matérias comuns junto, o fim precisa ser depois da prova: ${com(u)}. Elas entram depois dela.`, bt: ["", "Tirar a data"] } : null;
  }
  if (f < G.ini) return { trava: 1, t: "A data de fim é antes do começo. Escolha um dia depois.", bt: [vesp(u), "Usar " + br(vesp(u)) + ", véspera da prova"] };
  const bt = [vesp(u), "Terminar em " + br(vesp(u))];
  if (f >= u.data) return ps.length === 1 ? { t: `${f === u.data ? "Esse é o dia da prova" : "Essa data passa da prova"} de ${com(u)}. O estudo vai só até a véspera, ${br(vesp(u))}.`, bt } : { t: `${f === u.data ? "Esse é o dia da última prova" : "Essa data passa das provas"}: ${juntaE(ps.map(com))}. O estudo para cada uma vai só até a véspera dela.`, bt };
  if (f >= vesp(u)) return null;
  if (ps.length === 1) return { leve: 1, t: `As matérias terminam em ${br(f)}, e os ${diasAte(u.data) - diasAte(f) - 1} dias até a prova ficam para revisão.`.replace("os 1 dias até a prova ficam", "o dia que sobra até a prova fica") };
  const antes = ps.filter(p => p.data <= f), cort = ps.filter(p => vesp(p) > f), sem = cort.filter(p => ps.some(q => q.data < p.data && q.data >= f));
  return { t: `${cort.length > 1 ? "Estas provas ficam" : "Esta prova fica"} com a preparação cortada: ${juntaE(cort.map(com))}. Depois de ${br(f)}, só revisão.${sem.length ? ` O que é só de ${juntaE(sem.map(nome))} fica de fora.` : ""}${antes.length ? ` Para ${juntaE(antes.map(com))}, o estudo vai até a véspera.` : ""}`, bt };
}
function fimHTML() {
  const a = avisoFim(), ps = escolhidos().map(provaG).filter(Boolean), u = ps[ps.length - 1];
  if (a) return `<div class="${a.leve ? "muted" : "aviso"} avf" ${a.leve ? "" : 'role="alert"'}>${esc(a.t)}${a.bt ? `<button type="button" class="btn sm" data-mt="fim|${a.bt[0]}">${esc(a.bt[1])}</button>` : ""}</div>${a.leve ? `<button type="button" class="btn sm" data-mt="semfim">Tirar a data</button>` : ""}`;
  if (semData()) return `<p class="muted" style="margin:6px 0 0">Serve para quem não tem prova marcada. A canoa segue essa data.${G.fim ? ` <button type="button" class="btn sm" data-mt="semfim" style="margin-top:6px">Tirar a data</button>` : ""}</p>`;
  return u ? `<p class="muted" style="margin:6px 0 0">${G.fim ? `Termina em ${br(G.fim)}, véspera da prova.` : `Em branco, vai até ${br(addD(u.data, -1))}, véspera ${ps.length > 1 ? "da última prova" : "da prova"}.`}</p>` : "";
}
const horasHTML = () => { const n = G.p * G.dias.size; return `${n ? `${emHoras(n)} por semana, em ${plural(G.dias.size, "dia", "dias")}.` : ""}${G.p > 2 ? " Quando houver revisão prevista, uma das horas do dia fica para ela." : ""}`; };
/* mexe só no texto de baixo, sem refazer a tela: refazer tira o cursor de quem digita e engole o toque no botão seguinte */
const pinta = (id, h) => { const e = document.getElementById(id); if (e) e.innerHTML = h; };
function poeHoras(n, fora) {
  G.p = n; pinta("mt_hn", (fora ? "Dá para escolher de 1 a 8 horas. " : "") + horasHTML()); const c = document.querySelector(".nh"); if (!c) return;
  const [a, b] = c.querySelectorAll("button"); a.disabled = n < 2; b.disabled = n > 7; c.querySelector("span").textContent = (n === 1 ? "hora" : "horas") + " por dia";
}
function cliqueMontar(x) {
  if (!G) iniciaG(""); const [k, v] = x.split("|"), y = scrollY; G.erro = "";
  if (k === "g") { if (G.auto) { G.gs = new Set([v]); G.auto = false; } else if (!G.gs.delete(v)) G.gs.add(v); G.mats = {}; }
  if (k === "cargo") { const [g, c] = v.split(":"); G.cargos[g] = c; G.mats = {}; }
  if (k === "semfim") G.fim = "";
  if (k === "obj") G.obj = v;
  if (k === "d") { G.dias.has(+v) ? G.dias.delete(+v) : G.dias.add(+v); }
  if (k === "h") G.p = limpaHoras(G.p + +v);
  if (k === "fim") G.fim = v;
  if (k === "volta") { G.plano = null; V.montar(); return scrollTo({ top: 0 }); }
  if (k === "ver") {
    const pv = provaG(escolhidos()[0] || {}), av = avisoFim();
    G.erro = !/^\d{4}-\d{2}-\d{2}$/.test(G.ini) ? "Escolha o dia em que você vai começar." : G.ini < hoje() ? "Escolha hoje ou um dia depois de hoje." : diasAte(G.ini) > 730 ? "Escolha um começo dentro dos próximos dois anos." : av && av.trava ? av.t : G.fim && diasAte(G.fim) > 1100 && semData() ? "Escolha uma data-limite dentro dos próximos três anos." : "";
    if (!G.erro) { const r = calcula(); if (r.erro) G.erro = ERROS_G[r.erro] + (r.erro === "prova" && pv ? " A prova é em " + br(pv.data) + "." : ""); else G.plano = r; }
    V.montar(); if (G.plano) return scrollTo({ top: 0 }); document.getElementById("mt_erro")?.scrollIntoView({ block: "center" }); return;
  }
  if (k === "salvar") return salvaPlano();
  V.montar(); scrollTo({ top: y });
}
function salvaPlano() {
  const r = G.plano; if (!r) return;
  if (D.crono && Object.keys(D.crono.dias).length && !confirm("Trocar o seu cronograma por este, de hoje em diante? O que você já marcou como Feito continua no mapa de constância. Seus quizzes, erros e revisões também continuam.")) return;
  /* seções que caem, para as revisões: a soma dos concursos; ficha que cai inteira em um deles não tem limite */
  const secoes = {}, tudo = new Set(); for (const s of r.segs) for (const f of s.fs) { if (!f.parcial) tudo.add(f.id); secoes[f.id] = [...new Set([...lista(secoes[f.id]), ...f.secoes.map(x => x.id)])]; } tudo.forEach(id => delete secoes[id]);
  const gs = r.segs.map(s => s.g.id), cargos = {}; for (const s of r.segs) if (cargoDe(s.g)) cargos[s.g.id] = cargoDe(s.g).id;
  trocaCrono({ modelo: "auto-" + gs.join("-"), ...comHist(r.dias), auto: { grupo: gs[0], grupos: gs, cargo: cargos[gs[0]] || "", cargos, ...(G.fim ? { [semData() ? "meta" : "fim"]: G.fim } : {}), dias: [...G.dias], partes: G.p, secoes, lidos: [...jaFeito()] }, ...levaObj(semData() ? G.obj : undefined) }, "Cronograma salvo. Você pode editar qualquer dia na aba Cronograma.");
}
V.montar = (gid) => {
  if (!temGerador()) { app.innerHTML = escolhaCrono("Monte seu cronograma"); return; }
  if (!G) iniciaG(gid);
  if (G.plano) return telaResumo();
  const ab = document.querySelector(".monta details.mm"); if (ab) G.abre = ab.open;
  const comum = x => x.tipo === "comum", gs = escolhidos(), fs = [], pv = gs.length ? provaG(gs[0]) : null;
  for (const g of gs) for (const f of fichasG(g)) { const o = fs.find(x => x.id === f.id); if (!o) fs.push(f); else { o.resta += f.resta; o.marcada = G.mats[f.id] ?? (o.marcada || f.marcada); o.comecou = o.comecou || f.comecou || (!o.resta !== !f.resta); } }
  const n = fs.filter(f => f.marcada).length;
  const sub = x => { const c = provaDe(x), q = fichasDe(x).length, f = faltaDe(x).length;
    return comum(x) ? `Sem prova marcada. ${q} matérias que servem para mais de um concurso` : !q ? "Ainda sem fichas. " + (c.data ? "" : "O edital não saiu") : c.data && diasAte(c.data) <= 0 ? "A prova já passou, em " + br(c.data) : `${c.data ? "Prova em " + br(c.data) : "Sem data de prova"} · ${q} fichas${f ? ` · ${f} ${f === 1 ? "item" : "itens"} do edital sem ficha` : ""}`; };
  const op = (k, v, on, t) => `<button data-mt="${k}|${v}" aria-pressed="${on}">${t}</button>`;
  app.innerHTML = `<div class="card monta"><h2 style="font-size:22px">Cronograma automático</h2>
  <h3><i>1</i>O que você vai estudar?</h3><p class="muted" style="margin:0 0 10px">Pode marcar mais de um. A prova mais próxima vem primeiro, e matéria que cai em mais de uma é lida uma vez só.</p><div class="esc" role="group" aria-label="O que estudar">${gruposTodos().filter(x => !x.solto).map(x => `<button data-mt="g|${esc(x.id)}" aria-pressed="${G.gs.has(x.id)}" ${podeG(x) ? "" : "disabled"}><i class="cx" aria-hidden="true">${G.gs.has(x.id) ? VISTO : ""}</i><span><b>${esc(x.nome)}</b><small>${esc(sub(x))}</small></span></button>`).join("")}</div>
  <p class="muted" style="margin:8px 0 0">Vai fazer outro concurso? Mande o edital para o Salatiel. Depois que ele cadastrar, o concurso aparece aqui.</p>
  ${gs.filter(g => lista(g.cargos).length).map(g => `<p style="margin:14px 0 6px;font-weight:600">Qual cargo${gs.length > 1 ? " na " + esc(nomeC(g)) : ""}?</p><div class="op" role="group" aria-label="Cargo">${g.cargos.map(c => op("cargo", esc(g.id + ":" + c.id), c.id === cargoDe(g).id, esc(c.t))).join("")}</div>`).join("")}
  <details class="mm" style="margin-top:10px" ${G.abre ? "open" : ""}><summary>Escolher as matérias (${n} de ${fs.length})</summary>${fs.map(f => `<label><input type="checkbox" data-mtmat="${f.id}" ${f.marcada ? "checked" : ""} ${f.resta ? "" : "disabled"}><span>${esc(f.n)}${!f.resta ? ' <span class="pill ok">já estudada</span>' : f.comecou ? ' <span class="pill ch">continua de onde parou</span>' : ""}</span></label>`).join("")}</details>
  <h3><i>2</i>Quando você começa e termina?</h3><div class="dts"><div><label for="mt_ini">Começo</label><input id="mt_ini" type="date" min="${hoje()}" value="${esc(G.ini)}"></div><div><label for="mt_fim">Fim (opcional)</label><input id="mt_fim" type="date" min="${esc(G.ini || hoje())}" value="${esc(G.fim)}"></div></div><div id="mt_avf">${fimHTML()}</div>
  ${semData() ? `  <label for="mt_obj" style="margin-top:14px">Qual é o seu objetivo? (opcional)</label><input id="mt_obj" type="text" maxlength="50" autocomplete="off" placeholder="Escreva do seu jeito" value="${esc(G.obj)}"><div class="oe">${EXOBJ.map(x => `<button type="button" data-mt="obj|${esc(x)}">${esc(x)}</button>`).join("")}</div><p class="muted" style="margin:6px 0 0">Ele fica no topo do Início, acima da canoa. Dá para mudar depois.</p>` : ""}
  <h3><i>3</i>Em quais dias você pode estudar?</h3><div class="sem7" role="group" aria-label="Dias da semana">${SEM7.map(d => `<button data-mt="d|${d}" aria-pressed="${G.dias.has(d)}" aria-label="${DIAS[d]}">${DIAS3[d]}</button>`).join("")}</div>
  <h3><i>4</i>Quantas horas por dia?</h3><div class="nh"><button type="button" class="btn" data-mt="h|-1" aria-label="Menos uma hora" ${G.p > 1 ? "" : "disabled"}>−</button><input id="mt_h" type="number" inputmode="numeric" min="1" max="8" step="1" value="${G.p}" aria-label="Horas por dia, de 1 a 8"><button type="button" class="btn" data-mt="h|1" aria-label="Mais uma hora" ${G.p < 8 ? "" : "disabled"}>+</button><span>${G.p === 1 ? "hora" : "horas"} por dia</span></div><p class="muted" id="mt_hn" style="margin:6px 0 0" aria-live="polite">${horasHTML()}</p>
  ${G.erro ? `<div class="aviso" id="mt_erro" role="alert" style="margin:16px 0 0">${esc(G.erro)}</div>` : ""}
  <div class="row" style="margin-top:20px"><button class="btn main" data-mt="ver" style="width:100%">Ver o resumo</button></div>
  <p class="muted" style="margin:8px 0 0">Nada é salvo ainda. Primeiro você confere.</p></div>
  ${D.crono ? "" : `<div class="card"><h2>Prefere outro jeito?</h2><div class="row">${CRONOS.map(c => `<button class="btn sm" data-modelo="${esc(c.id)}">${esc(c.titulo)}</button>`).join("")}<button class="btn sm" data-act="crono-zero">Montar do zero</button></div></div>`}`;
};
const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
/* o que faria caber tudo: tirar o fim antecipado, mais horas por dia, todos os dias, ou os dois */
function saida() {
  const cabe = o => { const r = calcula(o); return !r.erro && r.resumo.cabe; }, mais = o => { for (let p = G.p + 1; p <= 8; p++) if (cabe({ ...o, partes: p })) return p; return 0; };
  if (!semData() && G.fim && cabe({ fim: "" })) return "Sem a data de fim, caberia tudo.";
  let p = mais({}); if (p) return `Com ${p} horas por dia, caberia tudo.`;
  if (G.dias.size < 7) { if (cabe({ dias: SEM7 })) return "Com todos os dias da semana, caberia tudo."; p = mais({ dias: SEM7 }); if (p) return `Com ${p} horas por dia, todos os dias, caberia tudo.`; }
  return "Mesmo com 8 horas por dia, todos os dias, não caberia tudo.";
}
/* avisos de um concurso: o que não coube, o tempo justo e os itens do edital sem ficha */
function avisosG(s, varios) {
  const r = s.resumo, c = r.cont, falta = faltaG(s.g), avs = [], de = varios ? "Para " + esc(nomeC(s.g)) + ", " : "", o = varios ? "o" : "O";
  if (r.fora.length) avs.push(`<strong>${de}${o} tempo não dá para tudo.</strong> Dei prioridade ao que rende mais pontos por hora de estudo. Ficou de fora:<ul class="falta">${r.fora.map(f => `<li><b>${esc(f.n)}</b>${f.tudo ? "" : f.secs ? ": " + esc(f.secs) + (f.quiz ? " e o quiz" : "") : ": o quiz"}${f.desde ? " (só abre em " + br(f.desde) + ")" : ""}</li>`).join("")}</ul>${r.fora.every(f => f.desde) ? "" : varios ? "" : saida() + " Se sobrar uma hora, comece pelos mapas do que ficou de fora."}`);
  else if (r.semErros || r.semLei) avs.push(`<strong>${de}${o} tempo está justo.</strong> Todas as fichas e quizzes couberam, mas sem ${juntaE([r.semErros ? "as horas de caderno de erros" : "", r.semLei ? "a leitura da lei seca" : ""].filter(Boolean))}.`);
  if (falta.length) avs.push(`<strong>${de}${plural(falta.length, "item do edital ainda não tem", "itens do edital ainda não têm")} ficha aqui.</strong> Este cronograma sozinho não cobre a prova toda.${c.fora ? ` Separei ${emHoras(c.fora)} para você estudar isso com outro material.` : " Reserve outro tempo para eles."}<details style="margin-top:6px"><summary>Ver a lista</summary><ul class="falta">${falta.map(f => `<li>${esc(nomeFalta(f))}</li>`).join("")}</ul></details>`);
  if (r.revLembrete) avs.push(`<strong>${de}${varios ? "as" : "As"} revisões ficam como lembrete.</strong> O tempo já está todo com matéria, então elas aparecem na nota do dia, sem hora só para elas.`);
  return avs;
}
/* para onde vai o tempo depois que a matéria acaba */
const sobraTxt = c => { const l = [c.treino ? emHoras(c.treino) + " de treino e releitura" : "", c.sim ? plural(c.sim, "simulado", "simulados") : "", c.erros ? emHoras(c.erros) + " de caderno de erros" : ""].filter(Boolean); return l.length ? juntaE(l) : ""; };
const avisoBox = x => `<div class="box av" style="white-space:normal">${x}</div>`;
const pesDoResumo = () => `<div class="row" style="margin-top:18px"><button class="btn main" data-mt="salvar">Salvar cronograma</button><button class="btn" data-mt="volta">Mudar respostas</button></div>
  <p class="muted" style="margin:8px 0 0">${temFeito() ? "Ao salvar, ele vale de hoje em diante, e o que você já marcou como Feito continua no mapa de constância. " : D.crono && Object.keys(D.crono.dias).length ? "Ao salvar, ele entra no lugar do seu cronograma atual. " : ""}Fica só neste aparelho, e você pode mudar qualquer dia depois. Na hora do quiz, use o botão daqui: o que aparece dentro da ficha não abre para você.</p>`;
const primeiros = dias => `<h3>Os primeiros dias</h3>${Object.keys(dias).sort().slice(0, G && G.p > 2 ? 2 : 4).map(d => { const x = dias[d]; return `<div class="prev"><b>${DIAS3[parseD(d).getDay()]}, ${br(d).slice(0, 5)}</b>${partesDe(x).map((k, i, l) => `<p>${l.length > 1 ? `<span class="hn">${nomeHora(x, k)}</span> ` : ""}${rico(x[k])}</p>`).join("") || `<p>${rico(x.h1)}</p>`}</div>`; }).join("")}`;
const quandoEntra = l => `<details style="margin-top:6px"><summary>Ver quando entra cada matéria</summary><div class="sb">${l.map(o => `<span>${esc(o.n)}</span><b>${br(o.de).slice(0, 5)}${o.ate !== o.de ? " a " + br(o.ate).slice(0, 5) : ""}</b>`).join("")}</div></details>`;
/* resumo com mais de um concurso: um bloco por prova, com o que é só dela, o que se repete e o que ainda falta */
function resumoVarios() {
  const { dias, segs, resumo } = G.plano, bons = segs.filter(s => s.resumo), t = k => bons.reduce((a, s) => a + s.resumo.cont[k], 0), dm = d => br(d).slice(0, 5);
  const cq = (n, c = "") => `<span class="cq ${c}">${c === "ja" ? VISTO : ""}${esc(n)}</span>`, bl = (tit, l) => l.length ? `<p class="r">${tit}</p>${l.join("")}` : "";
  const bloco = (s, k) => {
    const nome = nomeC(s.g), quando = !s.pv ? `A partir de ${dm(s.ini)}` : k ? `De ${dm(s.ini)} a ${dm(addD(s.pv.data, -1))}` : `Até ${dm(s.pv.data)}`, cg = cargoDe(s.g);
    if (!s.resumo) return `<div class="et"><h3>${k + 1}. ${esc(nome)}${s.pv ? ", " + dm(s.pv.data) : ""}</h3><p>${s.erro === "vazio" ? "Você já estudou todas as matérias daqui. Elas voltam só nas revisões." : `Não sobra dia de estudo ${k ? `depois de ${esc(nomeC(segs[k - 1].g))} e ` : ""}antes desta data. ${k ? "O que cai nas duas já entra no plano da anterior." : ""}`}</p></div>`;
    const tira = new Set(s.resumo.fora.filter(f => f.tudo).map(f => f.id)), vivas = s.fs.filter(f => f.marcada && f.resta && !tira.has(f.id)), depois = new Set(segs.slice(k + 1).flatMap(x => x.fs.map(f => f.id)));
    const ja = s.fs.filter(f => f.secoes.some(x => f.feitos.has(f.id + "-" + x.id)) && (!f.resta || [...s.antes].some(x => base(x) === f.id)));
    const falta = f => { const todas = secoesDe(f.id).map(x => x.id), n = f.secoes.filter(x => !f.feitos.has(f.id + "-" + x.id)).map(x => x.id); return !n.length ? ": só o quiz" : n.length < todas.length ? (n.length > 1 ? ": só as seções " : ": só a seção ") + PLANO.faixa(n, todas) : ""; };
    const a = s.resumo.cont.ler, b = s.solo ? s.solo.cont.ler : 0;
    return `<div class="et"><h3>${k + 1}. ${quando}: ${esc(nome)}</h3>${cg ? `<p class="muted">${esc(cg.t)}</p>` : ""}
    ${k ? bl("Já lidas até aqui, não repetem", ja.map(f => cq(f.n, "ja"))) + bl("Entram agora", vivas.map(f => cq(f.n + falta(f)))) : bl("Só desta prova", vivas.filter(f => !depois.has(f.id)).map(f => cq(f.n + falta(f)))) + bl("Servem também para " + (segs.length > 2 ? "as próximas" : esc(nomeC(segs[1].g))), vivas.filter(f => depois.has(f.id)).map(f => cq(f.n + falta(f), "dup"))) + bl("Já estudadas", ja.filter(f => !f.resta).map(f => cq(f.n, "ja")))}
    ${k && b > a && s.solo.cabe && s.resumo.cabe ? `<p style="margin-top:8px"><b>Leitura: ${emHoras(a)} em vez de ${b}.</b></p>` : ""}${s.resumo.limite ? `<p style="margin-top:8px">${s.resumo.limite < s.ini ? "Aqui é só revisão do que você já viu." : `Matéria nova até ${dm(s.resumo.limite)}. Depois, só revisão até a prova.`}</p>` : ""}${avisosG(s, true).map(avisoBox).join("")}</div>`;
  };
  const linhas = [...(semData() && limpaObj(G.obj) ? [["Objetivo", esc(limpaObj(G.obj))]] : []), ["Começo", br(resumo.inicio)], ...segs.filter(s => s.pv).map(s => [(s.pv.meta ? "Meta: " : "Prova: ") + nomeC(s.g), br(s.pv.data)]), ...(segs.some(s => !s.pv) ? [["Fim", br(resumo.fim)]] : []), ["Dias de estudo", bons.reduce((a, s) => a + s.dias, 0)], ["Horas de estudo", bons.reduce((a, s) => a + s.resumo.nHoras, 0)], ["Leitura de fichas", emHoras(t("ler"))], ["Quizzes", emHoras(t("quiz") + t("rec"))], ...(t("rev") ? [["Revisões", emHoras(t("rev"))]] : []), ...(t("fora") ? [["Itens sem ficha", emHoras(t("fora"))]] : [])];
  app.innerHTML = `<div class="card monta"><h2 style="font-size:22px;margin-bottom:4px">Seu cronograma</h2><div class="muted">${esc(juntaE(segs.map(s => nomeC(s.g))))}</div>
  <div class="sb" style="margin:14px 0">${linhas.map(([a, b]) => `<span>${esc(a)}</span><b>${b}</b>`).join("")}</div>
  ${segs.map(bloco).join("")}
  <div style="margin-top:22px">${primeiros(dias)}</div>${quandoEntra(bons.flatMap(s => s.resumo.ordem.map(o => bons.length > 1 ? { ...o, n: o.n + " (" + nomeC(s.g) + ")" } : o)))}
  ${pesDoResumo()}</div>`;
}
function telaResumo() {
  if (G.plano.segs.length > 1) return resumoVarios();
  const s = G.plano.segs[0], g = s.g, pv = s.pv, { dias, resumo: r } = G.plano, c = r.cont, cg = cargoDe(g), avs = avisosG(s);
  const linhas = [...(semData() && limpaObj(G.obj) ? [["Objetivo", esc(limpaObj(G.obj))]] : []), ["Começo", br(r.inicio)], [pv ? pv.meta ? "Meta" : "Prova" : "Fim", br(r.fim)], ...(r.limite ? [["Fim das matérias", br(r.limite)]] : []), ["Dias de estudo", r.nDias], ["Horas de estudo", r.nHoras], ["Leitura de fichas", emHoras(c.ler)], ...(c.lei ? [["Lei seca", emHoras(c.lei)]] : []), ["Quizzes", emHoras(c.quiz + c.rec)], ...(c.rev ? [["Revisões", emHoras(c.rev)]] : []), ...(c.erros ? [["Caderno de erros", emHoras(c.erros)]] : []), ...(c.fora ? [["Itens sem ficha", emHoras(c.fora)]] : []), ...(c.treino ? [["Treino e releitura", emHoras(c.treino)]] : []), ...(c.sim ? [["Simulados", c.sim]] : []), ["Revisões previstas", r.nRev]];
  app.innerHTML = `<div class="card monta"><h2 style="font-size:22px;margin-bottom:4px">Seu cronograma</h2><div class="muted">${esc(g.nome)}${cg ? " · " + esc(cg.t) : ""}</div>
  <div class="sb" style="margin:14px 0">${linhas.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join("")}</div>
  ${avs.map(avisoBox).join("")}
  <p>${pv ? `${r.cabe && r.fimMateria ? `A matéria nova termina em ${br(r.fimMateria)}.${c.treino ? ` O tempo que sobra vira ${sobraTxt(c)}.` : ""}${r.livre ? ` ${emHoras(r.livre)} ${r.livre === 1 ? "ficou livre" : "ficaram livres"}, para não repetir a mesma tarefa no dia.` : ""} ` : ""}${r.limite ? `De ${br(r.inicioRev)} até a véspera da prova, ${plural(r.diasRev, "dia de estudo fica", "dias de estudo ficam")} só para revisão${c.sim ? " e simulado" : ""}.` : r.finais > 1 ? `Os últimos ${r.finais} dias de estudo, a partir de ${br(r.inicioFinal)}, são só de revisão${c.sim ? " e simulado" : ""}.` : "O último dia de estudo fecha com revisão."}` : `As matérias terminam em ${br(r.fimMateria)}, e o plano fecha com uma revisão geral.${r.revDepois ? ` As últimas revisões aparecem em Revisões até ${br(r.revDepois)}.` : ""}`}</p>
  ${primeiros(dias)}
  ${quandoEntra(r.ordem)}
  ${pesDoResumo()}</div>`;
}


/* ---------- revisão espaçada dos assuntos ----------
   D.estudos: {id, titulo, data (dia do estudo), r1, r2, r3 (marcas antigas, das datas fixas de 1, 7 e 30 dias; continuam sendo gravadas)} e:
     feitas: uma linha por revisão feita, a última por último: {d (dia), em (ISO), p (% de acerto sem contar chute; null se marcou à mão), q (questões), n (nível depois dela), dias (espera até a próxima), r (marcas antigas que ela ligou), via: "quiz", "dia" ou "mao"}.
     corte: quantas linhas de feitas são de antes de registrar o estudo de novo.
   Próxima data = dia da última revisão + dias. Sem nenhuma em feitas, valem as datas antigas: a primeira marca que falta (data + 1, 7 ou 30).
   Depois de cada revisão (proxNivel), com ESPERA = dias por nível:
     90% ou mais (com 5 questões ou mais): sobe um nível e espera uma vez e meia; 80% ou mais, ou marcada à mão: sobe um nível; de 60% a 79%: fica no nível e espera metade do próximo; menos de 60%: recomeça, volta amanhã.
   Prova (ajusta): só as provas do cronograma da pessoa (grupos marcados, modelo carregado ou dia de prova na data de um concurso; TAF e meta própria ficam de fora). Sem cronograma, ou matéria que não cai nas provas dela: segue só pelo acerto.
     Nada no dia da prova nem depois dela, a não ser que a matéria caia em outra prova dela mais à frente. Quem ainda não reviu na semana final ganha uma data nela, espalhada entre 7 e 2 dias antes.
     Os erros do caderno (proxRev) usam a mesma regra.
   Hoje (planoRev): as vencidas, da mais fraca para a mais firme. Até RDIA por dia; se juntar mais, a cada dia entra um terço delas (metade ou todas, se a prova estiver a 2 ou 1 dia), sem passar de RMAX. Na semana final só entram as matérias daquela prova. */
const REV = [["r1", 1, "R1"], ["r2", 7, "R2"], ["r3", 30, "R3"]], ESPERA = [1, 7, 23, 45, 90], RDIA = 3, RMAX = 5, FINAL = 7;
const vencidasDe = e => REV.filter(([k, n]) => !e[k] && addD(e.data, n) <= hoje());
const difD = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const feitasDe = e => lista(e.feitas).slice(e.corte || 0);
function estado(e) {
  const u = feitasDe(e).slice(-1)[0]; if (u) return { ult: u.d, n: u.n || 0, dias: u.dias || 1, p: u.p ?? null };
  const k = REV.findIndex(([x]) => !e[x]); if (k < 0) return { ult: addD(e.data, 30), n: 3, dias: ESPERA[3], p: null };
  const a = k ? REV[k - 1][1] : 0; return { ult: addD(e.data, a), n: k, dias: REV[k][1] - a, p: null };
}
/* matéria -> provas da pessoa em que ela cai; guardado até o cronograma mudar */
let pvCh = "", pvMapa = {};
function provasMapa() {
  const C = D.crono, a = C && C.auto || {}, pd = C ? Object.values(C.dias).filter(d => d && d.data && d.tipo === "prova" && !d.meta).map(d => d.data).sort() : [];
  const ch = JSON.stringify([C && C.modelo, a.grupos, a.grupo, pd, GRUPOS.length, MAT.length, CONC.length]); if (ch === pvCh) return pvMapa;
  pvCh = ch; pvMapa = {}; if (!C) return pvMapa;
  const ids = new Set([...lista(a.grupos), a.grupo]);
  for (const g of GRUPOS) {
    const p = provaG(g); if (!p || /desist/i.test(provaDe(g).status || "") || !(ids.has(g.id) || C.modelo && lista(g.concursos).includes(C.modelo) || pd.includes(p.data))) continue;
    const fs = fichasDe(g); fs.forEach((f, i) => (pvMapa[mid(f.m)] = pvMapa[mid(f.m)] || []).push({ d: p.data, nome: g.curto || g.nome, i, n: fs.length }));
  }
  for (const l of Object.values(pvMapa)) l.sort((x, y) => x.d < y.d ? -1 : 1);
  return pvMapa;
}
const provasDe = c => provasMapa()[c] || [];
/* devolve {d: data ou null, prova: a que manda na data, fim: cai na semana final dela, passou: não há mais prova pela frente} */
function ajusta(c, ult, cru, dias) {
  const l = provasDe(c); if (!l.length) return { d: cru };
  const f = l.filter(x => x.d > hoje()); if (!f.length) return { d: null, passou: true };
  for (const x of f) {
    const ini = addD(x.d, -FINAL), falta = ult < ini;
    if (cru < x.d && !(falta && dias >= 7 && cru < ini && cru > addD(ini, -4))) return { d: cru, prova: x, fim: cru >= ini };
    if (falta) return { d: addD(ini, Math.floor(x.i * (FINAL - 1) / x.n)), prova: x, fim: true };
  }
  return { d: null, prova: f[f.length - 1] };
}
const matRev = e => base(e.id);
const proxDe = e => { const s = estado(e); return ajusta(matRev(e), s.ult, addD(s.ult, s.dias), s.dias); };
function proxNivel(e, p, q) {
  const s = estado(e), n = Math.min(s.n + 1, ESPERA.length - 1);
  if (proxDe(e).d > hoje() && p === null) return { n: s.n, dias: s.dias }; // marcada à mão antes do dia: só conta a partir de hoje
  return p !== null && p < 60 ? { n: 0, dias: 1 } : p !== null && p < 80 ? { n: s.n, dias: Math.max(2, Math.round(ESPERA[n] / 2)) } : { n, dias: p >= 90 && q >= 5 ? Math.round(ESPERA[n] * 1.5) : ESPERA[n] };
}
function poeFeita(e, p, q, via) {
  const r = vencidasDe(e).map(x => x[0]), u = { d: hoje(), em: new Date().toISOString(), p, q, ...proxNivel(e, p, q), r, via };
  r.forEach(k => { e[k] = true; }); e.feitas = [...lista(e.feitas), u]; return u;
}
function tiraFeita(e) { const u = lista(e.feitas).slice(-1)[0]; if (!u) return; lista(u.r).forEach(k => { e[k] = false; }); e.feitas = e.feitas.slice(0, -1); }
/* Memória (estimativa, não é medida): começa entre 50% e 100% conforme o acerto da última revisão e cai um quinto a cada espera que passa. */
function acertoMat(c) {
  const t = D.tentativas.filter(t => t.total && (base(t.quiz) === c || t.materia === c)).sort((a, b) => (a.quando || a.data) < (b.quando || b.data) ? 1 : -1)[0];
  return t ? Math.round(((t.acertos || 0) - (t.acertosNoChute || 0)) / t.total * 100) : 80;
}
function memoria(e) {
  const s = estado(e), a = 50 + (s.p ?? acertoMat(matRev(e))) / 2, v = Math.max(5, Math.round(a * Math.pow(.8, Math.max(0, difD(s.ult, hoje())) / Math.max(1, s.dias))));
  return { v, ...(v >= 80 ? { k: "fi", t: "Firme" } : v >= 50 ? { k: "es", t: "Esfriando" } : { k: "fr", t: "Fria" }) };
}
const memBarra = e => { const m = memoria(e); return `<span class="mem ${m.k}">${barraP(m.v, "Memória estimada: " + m.t)}<b>${m.t}</b></span>`; };
const vence = e => { const d = proxDe(e).d; return !!d && d <= hoje(); };
const revHoje = e => (feitasDe(e).slice(-1)[0] || {}).d === hoje();
/* na semana final de uma prova, a matéria que não cai nela espera: devolve o nome dessa prova */
function depoisDa(e) {
  const h = hoje(), l = provasDe(matRev(e)), fx = Object.values(provasMapa()).flat().filter(x => x.d > h && addD(x.d, -FINAL) <= h).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  return fx && !l.some(x => x.d === fx.d) ? fx.nome : "";
}
function planoRev() {
  const h = hoje(), feitas = D.estudos.filter(revHoje).length, pd = !!D.crono && Object.values(D.crono.dias).some(d => d && d.data === h && d.tipo === "prova" && !d.meta);
  const l = D.estudos.filter(e => vence(e) && !depoisDa(e)).map(e => ({ e, x: proxDe(e), m: memoria(e).v })).sort((a, b) => a.m - b.m || (a.x.d < b.x.d ? -1 : 1));
  if (pd || !l.length) return { hoje: [], resto: [], prova: pd, feitas };
  const max = Math.max(1, Math.min(3, ...l.filter(x => x.x.prova).map(x => difD(h, x.x.prova.d)))), cabe = n => Math.min(RMAX, Math.max(RDIA, Math.ceil(n / max)));
  const k = Math.max(0, cabe(l.length + feitas) - feitas), resto = l.slice(k);
  /* em que dia fica cada uma das que sobraram, pela mesma conta */
  for (let i = 0, d = 1; i < resto.length; d++) for (let n = cabe(resto.length - i); n > 0 && i < resto.length; n--) { const x = resto[i++], a = addD(h, d); x.dia = x.x.prova && a >= x.x.prova.d ? null : a; }
  return { hoje: l.slice(0, k), resto, feitas };
}
/* Quiz de revisão: o de uma matéria tem até NREV questões; a Revisão do dia mistura as matérias de hoje, com rdTam() questões e pelo menos 3 por matéria.
   Questões de cada matéria: 1) erros e chutes do caderno, os de hoje primeiro (na Revisão do dia, no máximo metade, para o resultado falar da matéria toda);
   2) sorteio nos quizzes que a pessoa já terminou; 3) sorteio nos outros. Terminar marca a revisão de cada matéria que venceu; a que não venceu é treino e não muda de data. Sair no meio não marca. */
const NREV = 10, RTAM = [10, 15], KEY_TAM = "central-estudos:revisao";
const mapasDe = c => { const m = matPor(c); return m ? Object.keys(m).filter(k => /^mapa/.test(k) && url(m[k])).sort().map(k => m[k]) : []; };
const errosDe = c => filaE(D.erros.filter(e => ativo(e) && base(e.codigo) === c)).map(itemDoErro).filter(x => !x.flash);
function sorteaveis(c) {
  const auto = D.crono && D.crono.auto && D.crono.auto.secoes && D.crono.auto.secoes[c], cai = it => !Array.isArray(auto) || !auto.length || auto.includes(String(it.s || "").split("-")[1]);
  const ab = new Set(D.erros.filter(ativo).map(chaveErro)), fim = new Set(D.tentativas.map(x => x.quiz)), out = [[], []];
  for (const q of LISTA) if (!q.ordemFixa) q.questoes.forEach((it, j) => { const k = q.id + ":" + j; if (base(it.s || q.id) === c && !ab.has(k) && cai(it)) out[fim.has(q.id) ? 0 : 1].push({ ...it, qid: q.id, j, _k: k }); });
  return out;
}
const quantasRev = (c, tam = NREV) => Math.min(tam, errosDe(c).length + sorteaveis(c).flat().length);
function itensRev(c, tam = NREV, mxErro = tam) {
  const er = errosDe(c), its = er.slice(0, mxErro), usos = {};
  for (const x of D.tentativas) if (x.revisao || x.treino) for (const k of lista(x.itens)) usos[k] = (usos[k] || 0) + 1;
  for (const p of sorteaveis(c)) { const n = Math.min(tam - its.length, p.length); if (n > 0) { const s = sorteia(p, n, usos); its.push(...embaralha(s.length).map(i => s[i])); } }
  if (its.length < tam) its.push(...er.slice(mxErro, mxErro + tam - its.length));
  return its.map(x => ({ ...x, _m: c }));
}
function botoesRev(e, venceu) {
  const c = base(e.id), mp = mapasDe(c), n = quantasRev(c);
  return `<div class="row rb">${mp.map((u, i, a) => `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">${a.length > 1 ? "Mapa " + (i + 1) : "Abrir mapa"}</a>`).join("")}${conjuntosRev(c).length ? `<button class="btn sm" data-fcrev="${esc(e.id)}">Flashcards</button>` : ""}${n ? `<button class="btn ${venceu ? "main " : ""}sm" data-qrev="${esc(e.id)}">${venceu ? "Quiz de revisão" : "Quiz extra"}${n < NREV ? " (" + n + ")" : ""}</button>` : ""}${venceu ? `<button class="btn sm" data-feita="${esc(e.id)}">Já revi</button>` : ""}</div>`;
}
const voltaDaqui = () => view === "revisoes" ? ["#revisoes", "Voltar às revisões"] : ["#inicio", "Voltar ao início"];
function comecaRev(id) {
  const e = D.estudos.find(x => x.id === id); if (!e) return; const c = base(e.id), its = itensRev(c); if (!its.length) return;
  abre({ ...sessaoAvulsa("Revisão: " + e.titulo, "revisao", its, "REV-" + c), rot: "Quiz de revisão", rv: { ms: [{ id, mat: c }], reg: [], novos: 0 }, volta: voltaDaqui() });
}
/* Revisão do dia: tamanhos possíveis e quantas questões cabem a cada matéria */
const rdTams = k => [...new Set(RTAM.map(t => Math.max(t, 3 * k)))];
const rdTam = k => { const l = rdTams(k); let g = 0; try { g = +localStorage.getItem(KEY_TAM); } catch (e) { } return g === RTAM[1] ? l[l.length - 1] : l[0]; };
function rdDivide(l) {
  const v = l.map(x => ({ ...x, c: matRev(x.e), n: 0 })).map(x => ({ ...x, max: quantasRev(x.c, RTAM[1]) })).filter(x => x.max);
  for (let s = v.length ? rdTam(v.length) : 0, a = true; s > 0 && a;) { a = false; for (const x of v) if (s > 0 && x.n < x.max) { x.n++; s--; a = true; } }
  return v;
}
function comecaRevDia() {
  const v = rdDivide(planoRev().hoje); if (!v.length) return;
  const its = v.flatMap(x => itensRev(x.c, x.n, v.length > 1 ? Math.ceil(x.n / 2) : x.n));
  abre({ ...sessaoAvulsa("Revisão do dia", "revisao", embaralha(its.length).map(i => its[i]), v.length > 1 ? "REV-DIA" : "REV-" + v[0].c), rot: "Revisão do dia", rv: { ms: v.map(x => ({ id: x.e.id, mat: x.c })), reg: [], novos: 0 }, volta: voltaDaqui() });
}
/* só as questões das seções que caem no concurso do cronograma (quando o quiz inteiro cobra muita coisa de fora). Terminar põe a matéria na revisão espaçada. */
function comecaSec(c, secs) {
  const usos = {}, so = secs.map(x => c + "-" + x), pool = [];
  for (const x of D.tentativas) if (x.revisao) for (const k of lista(x.itens)) usos[k] = (usos[k] || 0) + 1;
  for (const q of LISTA) if (!q.ordemFixa) q.questoes.forEach((it, j) => { if (so.includes(it.s)) pool.push({ ...it, qid: q.id, j, _k: q.id + ":" + j }); });
  if (!pool.length) return aviso("Ainda não há questões destas seções.");
  const n = Math.min(20, pool.length), s = sorteia(pool, n, usos), its = embaralha(s.length).map(i => s[i]).map(x => { const e = D.erros.find(y => ativo(y) && y.quiz === x.qid && y.qn === x.j); return { ...x, _m: c, ...(e ? { erroId: e.id } : {}) }; });
  abre({ ...sessaoAvulsa("Questões: " + nomeMat(c), "revisao", its, "REV-" + c), rot: "Seções que caem", rv: { ms: [{ id: c, mat: c }], reg: [], novos: 0, rec: true }, volta: view === "cronograma" ? ["#cronograma", "Voltar ao cronograma"] : ["#inicio", "Voltar ao início"] });
}
/* ao sair de cada questão: erro do caderno segue as datas dele, e acerto no chute volta amanhã; questão sorteada errada ou chutada entra no caderno */
function fechaRev(i) {
  const it = play.items[i], a = play.ans[i], rv = play.rv; if (!it || it.flash || a === null || a === undefined || rv.reg[i]) return;
  const ok = a === it.c, ch = !!play.chute[i], d = hoje(); rv.reg[i] = true;
  if (it.erroId) return marcaRev(it.erroId, ok && !ch);
  if (ok && !ch) return;
  const reg = { data: d, codigo: it.s || it.qid, assunto: it.t || "", enunciado: it.q, marquei: txtAlt(i, a), certo: txtAlt(i, it.c), explicacao: it.e || "", tipo: ok ? "acerto no chute" : ch ? "erro no chute" : "erro", quiz: it.qid, qn: it.j, modo: "revisao", rev: { base: d, etapa: 0 }, ...motCampo(i) };
  const ja = D.erros.find(x => x.quiz === it.qid && x.qn === it.j);
  if (ja) { delete ja.concluido; Object.assign(ja, reg, { vezes: (ja.vezes || 1) + 1 }); } else D.erros.push({ id: uid(), vezes: 1, ...reg });
  rv.novos++; salva();
}
function salvaRev() {
  if (play.gravado) return; const its = play.items, rv = play.rv, lote = new Date().toISOString(), varias = rv.ms.length > 1;
  its.forEach((_, k) => fechaRev(k));
  for (const m of rv.ms) {
    const ks = its.map((_, k) => k).filter(k => its[k]._m === m.mat), secoes = {}, certa = k => play.ok[k] && !play.chute[k]; let e = D.estudos.find(x => x.id === m.id);
    for (const k of ks) { const s = its[k].s || its[k].qid; (secoes[s] = secoes[s] || { a: 0, t: 0 }).t++; if (play.ok[k]) secoes[s].a++; }
    m.t = ks.length; m.a = ks.filter(certa).length; m.ch = ks.filter(k => play.ok[k] && play.chute[k]).length; m.p = m.t ? Math.round(m.a / m.t * 100) : null;
    if (e && vence(e)) { m.u = poeFeita(e, m.p, m.t, varias ? "dia" : "quiz"); m.prox = proxDe(e); }
    else if (e) m.fica = proxDe(e);
    else if (rv.rec) { D.estudos.push({ id: m.mat, titulo: nomeMat(m.mat), data: hoje(), r1: false, r2: false, r3: false }); m.nova = true; }
    const tr = rv.pre && !m.u;
    D.tentativas.push({ id: uid(), quiz: rv.pre ? (tr ? rv.pre : "REV") + "-" + m.mat : varias ? "REV-" + m.mat : play.qid, titulo: tr ? rv.tit : varias || rv.pre ? "Revisão: " + nomeMat(m.mat) : play.titulo, modo: "revisao", ...(tr ? { treino: true, alvo: rv.alvo || null } : { revisao: true }), ...(rv.pre === "REL" ? { relampago: true } : {}), ...(rv.rec ? { recorte: true } : {}), materia: m.mat, revs: m.u ? m.u.r : [], lote, itens: ks.map(k => chaveIt(its[k])), data: hoje(), quando: lote, tempo: Math.round(play.elapsed * ks.length / its.length), acertos: ks.filter(k => play.ok[k]).length, total: ks.length, chutes: ks.filter(k => play.chute[k]).length, acertosNoChute: m.ch, secoes });
  }
  play.gravado = true; salva();
}
const br5 = d => br(d).slice(0, 5);
const quandoVolta = x => x.d ? (x.d <= hoje() ? "é para hoje" : x.d === addD(hoje(), 1) ? "volta amanhã" : "volta em " + br5(x.d)) + (x.fim ? `, na reta final para ${x.prova.nome}` : "") : x.passou ? "a prova já passou, não volta mais" : `não volta mais antes da prova (${x.prova.nome})`;
const porqueVolta = m => m.p === null ? "" : m.p >= 90 && m.t >= 5 ? "Foi muito bem, então demora mais." : m.p >= 80 ? "Foi bem, segue o ritmo normal." : m.p >= 60 ? "Quase lá, então volta um pouco antes." : "Ainda está fraca, então volta logo.";
function revFim() {
  const { ms, novos } = play.rv;
  return ms.map(m => m.nova ? `<div class="box good"><strong>A matéria entrou na revisão espaçada.</strong> A primeira revisão é ${br5(addD(hoje(), 1))}.</div>` : `<div class="box ${m.u ? "good" : "hint"} rfim">${cod(m.mat)}<strong>${m.a} de ${m.t}</strong>${m.ch ? ` <span class="muted">sem contar ${plural(m.ch, "chute", "chutes")}</span>` : ""}<br>${m.u ? `Revisão feita: ${esc(quandoVolta(m.prox))}.${m.prox.fim || !m.prox.d ? "" : " " + porqueVolta(m)}` : m.fica ? `Treino extra, antes do dia. A data não muda: ${esc(quandoVolta(m.fica))}.` : play.rv.conta || "Treino extra."}</div>`).join("") + (novos ? `<p class="muted">${novos === 1 ? "1 questão foi" : novos + " questões foram"} para o caderno de erros.</p>` : "");
}

/* ---------- flashcards (flashcards.json; as respostas ficam em D.flash, no aparelho) ----------
   Ordem da rodada, com até NCARD cartões: os que não sabia, os nunca vistos e os que sabia, do mais antigo para o mais novo.
   Não conta no acerto, não marca revisão e não marca ficha como estudada. */
const NCARD = 20;
function cartoesDe(x) { return (Array.isArray(x && x.cartoes) ? x.cartoes : []).filter(c => c && c.id && c.q && c.r); }
const conjuntosDe = c => FCS.filter(x => base(x.id) === c).sort((a, b) => a.id < b.id ? -1 : 1);
const conjuntosRev = c => conjuntosDe(c).filter(x => !x.depois || D.tentativas.some(t => t.quiz === x.depois));
function comecaFc(conj, nome, rv) {
  const l = conj.flatMap(x => { const r = D.flash[x.id] || {}; return cartoesDe(x).map(c => ({ ...c, _d: x.id, _r: r[c.id] })); }), k = c => !c._r ? "1" : c._r.ok ? "2" + c._r.em : "0";
  const its = embaralha(l.length).map(i => l[i]).sort((a, b) => k(a) < k(b) ? -1 : k(a) > k(b) ? 1 : 0).slice(0, NCARD); if (!its.length) return;
  play = { fc: true, fim: false, items: its, i: 0, virou: [], sabia: [], tot: l.length, nome, rv: null, rvId: rv || null, y: scrollY, ans: [], modo: "fc" }; render(); fcSobe();
}
const fcSobe = () => scrollTo({ top: Math.max(0, app.getBoundingClientRect().top + scrollY - document.querySelector("header").offsetHeight - 10) });
function telaFc() {
  const n = play.items.length, i = play.i; if (i >= n) return telaFcFim();
  const c = play.items[i], v = !!play.virou[i], s = play.sabia[i];
  /* só exibição: cada linha da resposta vira um item; "Rótulo: resto" destaca o rótulo. O texto do cartão não muda. */
  const linhas = String(c.r).split("\n").filter(x => x.trim()).map(x => { const m = x.match(/^([^:]{1,40}):\s+(.+)$/); return `<span class="fl">${m ? `<b>${esc(m[1])}:</b> ${esc(m[2])}` : esc(x)}</span>`; }).join("");
  app.innerHTML = `<div class="fcw"><div class="card fcd"><div class="fctop"><span class="fcm">${cod(c.s || base(c._d))}<span class="fca">${esc(c.t || "")}</span></span><span class="fcn">${i + 1}<small> de ${n}</small></span></div>${barraP(Math.round(i / n * 100), "Cartões passados")}
  ${v ? `<div class="fc verso" id="fcard" tabindex="-1"><span class="fq">${esc(c.q)}</span><span class="fr">${linhas}</span>${c.e ? `<span class="fe"><b>Por quê</b>${esc(c.e)}</span>` : ""}</div>
  <div class="fb"><button class="btn nao" data-fc="0" ${s === undefined ? "" : `aria-pressed="${s === false}"`}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>Não sabia</button><button class="btn sim" data-fc="1" ${s === undefined ? "" : `aria-pressed="${s}"`}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.500l4 4 8-9"/></svg>Sabia</button></div>`
    : `<button class="fc" id="fcard" data-fcvira="1"><span class="fq">${esc(c.q)}</span><span class="ft"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 9a7 7 0 0112-4.500M17 4v4h-4M17 11a7 7 0 01-12 4.500M3 16v-4h4"/></svg>Responda de cabeça e toque para virar</span><span class="fctx">${texu({ cara: "feliz" })}</span></button>`}
  <div class="row">${i ? `<button class="btn" data-act="fcvolta">Anterior</button>` : ""}<button class="btn" data-act="fcsair">Sair</button></div></div></div>`;
  document.getElementById("fcard").focus({ preventScroll: true });
}
function telaFcFim() {
  const n = play.items.length, a = play.sabia.filter(Boolean).length, f = n - a, e = play.rvId && D.estudos.find(x => x.id === play.rvId), qz = e && quantasRev(base(e.id));
  play.fim = true;
  app.innerHTML = `<div class="card"><div class="muted">Flashcards · ${esc(play.nome)}</div><h2 style="font-size:24px;margin:12px 0 6px">Você sabia ${a} de ${n}</h2>${barraP(Math.round(a / n * 100), "Cartões que você sabia", a === n)}
  <p>${play.treino ? "Foi um treino. Eles ainda aparecem primeiro na próxima vez, para confirmar." : f ? `${f === 1 ? "O que você não sabia aparece" : `Os ${f} que você não sabia aparecem`} primeiro na próxima vez.` : "Todos de cabeça."}${!play.treino && play.tot > n ? ` Esta rodada teve ${n} dos ${play.tot} cartões. Os outros vêm nas próximas.` : ""}</p>
  ${qz ? `<p class="muted">A revisão é marcada como feita quando você termina o quiz.</p>` : ""}
  <div class="row">${qz ? `<button class="btn main" data-qrev="${esc(e.id)}">Fazer o quiz de revisão</button>` : ""}${f ? `<button class="btn ${qz ? "" : "main"}" data-act="fcrep">Repetir ${f === 1 ? "o que" : `os ${f} que`} não sabia</button>` : ""}<button class="btn" data-act="fcsair">Voltar</button></div></div>`;
}
function fcClique(b) {
  const i = play.i, ds = b.dataset;
  if (ds.fcvira) { play.virou[i] = true; return telaFc(); }
  if (ds.fc) {
    const c = play.items[i], ok = ds.fc === "1"; play.sabia[i] = ok;
    if (!play.treino) { (D.flash[c._d] = D.flash[c._d] || {})[c.id] = { ok, em: new Date().toISOString() }; salva(); }
    play.i++; telaFc(); return play.fim ? scrollTo({ top: 0 }) : fcSobe();
  }
  if (ds.act === "fcvolta") { play.i--; telaFc(); return fcSobe(); }
  if (ds.act === "fcrep") { const its = play.items.filter((_, k) => !play.sabia[k]); play = { ...play, items: embaralha(its.length).map(k => its[k]), i: 0, virou: [], sabia: [], treino: true, fim: false }; telaFc(); return fcSobe(); }
  if (ds.qrev) return comecaRev(ds.qrev);
  if (ds.act === "fcsair") { const y = play.y; play = null; render(); scrollTo({ top: y }); }
}

/* visual das Revisões (31/12, aprovado por ele): botão dourado com o texugo remando, pílulas de tempo com relógio, selo "Hoje" com a matéria, linha do dia com borda dourada */
const RVRELOGIO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>`;
let rvQ = 0;
const rvCanoa = () => VISUAL.canoa ? VISUAL.canoa.replaceAll("cps", "crv" + ++rvQ) : "";
const rvSelo = l => `<span class="rvs"><span class="rvsh">Hoje</span>${l.map(c => `<span class="rvsm">${icone(c, true)}${esc(nomeF(c))}</span>`).join("")}</span>`;
/* cartão Revisões de hoje, no Início e em Revisões (só: sem as linhas, que já estão em Memória por matéria) */
function revLinha(x) {
  const e = x.e, at = difD(x.x.d, hoje()), c = matRev(e), dh = !x.dia && x.dia !== null;
  return `<details class="rl${dh ? " rhj" : ""}" ${aberto("rh-" + e.id)}><summary>${icone(c)}<span class="grow"><strong>${esc(nomeF(c))}</strong><span class="muted">${esc(c)} · ${x.dia ? x.dia === addD(hoje(), 1) ? "fica para amanhã" : "fica para " + br5(x.dia) : x.dia === null ? "não coube antes da prova" : at > 0 ? "era para " + br5(x.x.d) : "é para hoje"}</span>${memBarra(e)}</span></summary>${botoesRev(e, true)}</details>`;
}
function revisoesCard(so) {
  if (!D.estudos.length) return "";
  const p = planoRev(), v = rdDivide(p.hoje), n = v.reduce((a, x) => a + x.n, 0), ops = rdTams(v.length), t = rdTam(v.length), nm = p.hoje.length, tot = nm + p.resto.length + p.feitas;
  const px = D.estudos.map(e => proxDe(e).d).filter(d => d > hoje()).sort()[0], ult = p.resto.map(x => x.dia).filter(Boolean).pop() || hoje(), fora = p.resto.some(x => !x.dia);
  return `<div class="card rvd"><h2>Revisões de hoje</h2>${p.prova ? `<p>Hoje é dia de prova, então não tem revisão. Boa prova!</p>`
    : nm ? `${p.resto.length ? `<p>${fora ? `Juntaram ${tot} matérias e a prova está perto, então aqui estão as mais fracas. Das outras, passe pelo mapa, se der tempo.` : `Juntaram ${tot} matérias, então elas foram divididas em ${difD(hoje(), ult) + 1} dias, da mais fraca para a mais firme.`} Hoje ${nm === 1 ? "é só esta" : "são " + nm}${p.feitas ? `, e você já fez ${p.feitas}` : ""}.</p>` : ""}${n ? `<button class="btn rvb" data-rdia="1"><span class="rvc">${rvCanoa()}</span><span class="rvt"><b>${p.feitas ? "Continuar a revisão do dia" : "Começar a revisão do dia"}</b><small>${plural(n, "questão", "questões")}${v.length > 1 ? " misturadas" : ""}, uns ${n} minutos</small>${so ? rvSelo(p.hoje.map(x => matRev(x.e))) : ""}</span></button>${ops.length > 1 && v.some(x => x.max > x.n || t === ops[1]) ? `<div class="op rvp" role="group" aria-label="Tamanho da revisão">${ops.map((o, i) => `<button type="button" data-rtam="${RTAM[i]}" aria-pressed="${o === t}">${RVRELOGIO}${o} min</button>`).join("")}</div>` : ""}` : ""}${so ? "" : p.hoje.map(revLinha).join("") + `<p class="muted" style="margin:0">A barra estima quanto a matéria ainda está na memória.</p>`}`
      : p.resto.length ? `<p><strong>Por hoje está feito.</strong> ${fora ? "" : p.resto.length === 1 ? "Falta 1 matéria, que ficou para os próximos dias." : `Faltam ${p.resto.length} matérias, que ficaram para os próximos dias.`}</p>`
        : `<p class="${p.feitas ? "" : "muted"}">${p.feitas ? "<strong>Revisão de hoje feita.</strong>" : "Nenhuma revisão para hoje."} ${px ? "A próxima é " + (px === addD(hoje(), 1) ? "amanhã" : "em " + br(px)) + "." : ""}</p>`}${p.resto.length && !so ? `<details class="dob" ${aberto("rresto")}><summary class="muted">${nm ? "Ver as outras" : "Quer adiantar?"} (${p.resto.length})</summary>${p.resto.map(revLinha).join("")}</details>` : ""}${so ? "" : `<div class="row"><a class="btn sm" href="#revisoes">Ver todas</a></div>`}</div>`;
}
/* aba Revisões: uma linha por matéria, da mais fraca para a mais firme */
function memLinha(e, dia) {
  const c = matRev(e), x = proxDe(e), f = feitasDe(e), ant = REV.filter(([k]) => e[k] && !f.some(y => lista(y.r).includes(k))), v = vence(e), dh = v && !dia && !depoisDa(e);
  const li = ["Estudo em " + br(e.data), ...ant.map(([, n]) => `Revisão de ${plural(n, "dia", "dias")} feita`), ...f.map(y => `Revisão em ${br(y.d)}: ${y.p == null ? "marcada à mão" : y.p + "% de acerto"}`)];
  return `<details class="rl${dh ? " rhj" : ""}" ${aberto("rm-" + e.id)}><summary>${icone(c)}<span class="grow"><strong>${esc(nomeF(c))}</strong><span class="muted">${esc(c)} · ${v && depoisDa(e) ? "fica para depois da prova de " + esc(depoisDa(e)) : dia ? dia === addD(hoje(), 1) ? "fica para amanhã" : "fica para " + br5(dia) : esc(quandoVolta(x))}</span>${x.passou ? "" : memBarra(e)}</span></summary>
  <p class="muted rt">${esc(e.titulo)}</p><ul class="muted">${li.map(t => `<li>${t}</li>`).join("")}</ul>${botoesRev(e, v)}<div class="row rb">${v || revHoje(e) || x.passou ? "" : `<button class="btn sm" data-feita="${esc(e.id)}">Já revi por fora</button>`}${f.length ? `<button class="btn sm" data-desrev="${esc(e.id)}">Desfazer a última revisão</button>` : ""}<button class="btn sm" data-delrev="${esc(e.id)}">Tirar das revisões</button></div></details>`;
}
// Tela vazia de Revisões: cena das boias com o texugo do nível da pessoa
const rvzCache = {};
function rvzCena() {
  const c = document.querySelector("[data-rvz]"); if (!c) return;
  const t = getComputedStyle(document.documentElement).colorScheme.includes("dark") ? "escuro" : "claro";
  const put = s => {
    let nm = 1; try { nm = Math.max(1, ...Object.values(resumo().niv)); } catch (e) {}
    if (nm > 1) s = s.replace(/<svg class="ctx"[^>]*>[\s\S]*?<\/svg>/, evo(nm).replace('class="txg evo', 'class="ctx evo').replace("<svg ", '<svg x="3" y="19.2" width="62" height="74" '));
    c.innerHTML = s;
    const v = c.querySelector("svg");
    if (v && v.pauseAnimations && matchMedia("(prefers-reduced-motion: reduce)").matches) v.pauseAnimations();
  };
  if (rvzCache[t]) return put(rvzCache[t]);
  fetch("img/rev-boias-" + t + ".svg").then(r => r.ok ? r.text() : Promise.reject()).then(s => { rvzCache[t] = s; put(s); })
    .catch(() => { c.innerHTML = `<img src="img/rev-boias-${t}.svg" alt="" style="width:100%;display:block">`; });
}
V.revisoes = () => {
  const p = planoRev(), hj = new Set(p.hoje.map(x => x.e.id)), dias = Object.fromEntries(p.resto.map(x => [x.e.id, x.dia])), h = hoje();
  const l = D.estudos.map(e => ({ e, p: proxDe(e).passou ? 2 : hj.has(e.id) ? 0 : 1, m: memoria(e).v })).sort((a, b) => a.p - b.p || a.m - b.m).map(x => x.e);
  app.innerHTML = `${revisoesCard(true)}<div class="card"><h2>${l.length ? "Memória por matéria" : "Revisão espaçada"}</h2>${l.length ? `<details class="dob rvcf" ${aberto("rcf")}><summary class="muted">Como funciona</summary><p class="muted">Aqui voltam as <b>matérias</b> que você estudou. Os <b>erros</b> voltam na Revanche, no Início e no Caderno de erros.</p><p class="muted">A barra é uma estimativa, pelo seu acerto e pelos dias desde a última revisão. Toque na matéria para abrir mapa, flashcards e quiz.</p><p class="rvlg"><span class="mem fr"><b>Fria</b></span><span>abaixo de 50%</span><span class="mem es"><b>Esfriando</b></span><span>de 50% a 79%</span><span class="mem fi"><b>Firme</b></span><span>80% ou mais</span></p></details>${l.map(e => memLinha(e, dias[e.id])).join("")}` : `<p class="muted rlinha">Aqui voltam as <b>matérias</b> que você estudou. Os <b>erros</b> voltam na Revanche, no Início e no Caderno de erros.</p><div class="rvz"><div class="rvz-cena" data-rvz></div><h3>Cada matéria vira uma boia no rio</h3><p>Quando você termina um quiz, a matéria acende uma boia: volta em 1 dia, depois em 7 e em 30. Quanto melhor o acerto, mais longe fica a próxima.</p><div class="rvz-b" aria-hidden="true"><div><span style="color:var(--mem-fria)">Fria</span><i style="--w:28%;--c:var(--mem-fria)"></i></div><div><span style="color:var(--mem-esfriando)">Esfriando</span><i style="--w:58%;--c:var(--mem-esfriando)"></i></div><div><span style="color:var(--mem-firme)">Firme</span><i style="--w:88%;--c:var(--mem-firme)"></i></div></div><p class="rvz-nota">Assim vai ficar a memória de cada matéria.</p><a class="rvx fpq" href="#quizzes"><span><b>Fazer meu primeiro quiz</b></span></a></div>${(queueMicrotask(rvzCena), "")}`}
  <details class="dob" ${aberto("rcomo")}><summary class="muted">Como a data é escolhida</summary><p class="muted">A primeira revisão é no dia seguinte ao estudo. Depois, o quiz de revisão decide, sem contar acerto no chute:</p><ul class="muted"><li><b>90% ou mais:</b> demora mais para voltar (11 dias, depois 35).</li><li><b>De 80% a 89%:</b> ritmo normal (7 dias, depois 23).</li><li><b>De 60% a 79%:</b> volta um pouco antes.</li><li><b>Menos de 60%:</b> volta no dia seguinte.</li></ul><p class="muted">Se a matéria cai em uma prova do seu cronograma, nenhuma revisão passa da prova, e ela volta uma última vez na semana antes. Se também cair em outra prova sua, continua até lá.</p></details></div>
  <div class="card"><details class="dob" style="margin-top:0" ${aberto("rmao")}><summary><strong>Registrar à mão um assunto estudado</strong></summary><form id="frev" style="margin-top:12px"><div class="f2">
   <div><label for="r_cod">Código</label><input id="r_cod" placeholder="Ex.: NC03" required></div>
   <div><label for="r_data">Data do estudo</label><input id="r_data" type="date" value="${h}" required></div></div>
   <label for="r_tit">Assunto</label><input id="r_tit" placeholder="Em branco: usa o título do material">
   <div class="row"><button class="btn main">Salvar</button></div></form></details></div>`;
};

/* ---------- ficha para ler dentro do app ----------
   Cada ficha é um arquivo à parte (fichas/<código>.json), baixado só quando a pessoa abre. Entra pelo campo `ficha` do materiais.json ("fichas/mg01.json"); link https no lugar abre em outra aba.
   Formato: {codigo, topo, titulo, meta[], legenda, drive (data da versão), secoes[[id, código, nome]], blocos[]}. Bloco: leg (legenda), h (seção; i = id, x), h2 e h3 (x), p e rod (x),
   cx (caixa; c = ctx, lei, tra, peg, mac, num ou qst; k = nome; p[]), tb (tabela; c = lei ou az; h[] = cabeçalho; r[][] = linhas). No texto só valem b, i, u, s, sup, sub, mark e <a endereço>; o resto é texto puro.
   Endereço: #ficha-mg01 abre onde a pessoa parou (ou no começo), #ficha-mg01-s3 abre na seção 3. */
const arqFicha = m => /^fichas\/[a-z0-9]+\.json$/.test((m && m.ficha) || "") ? m.ficha : "";
const linkFicha = (c, s) => "#ficha-" + c.toLowerCase() + (s ? "-" + s.toLowerCase() : "");
const fichaDoHash = h => { const m = h.match(/^ficha-([a-z]+\d+)(?:-(.+))?$/); return m && arqFicha(matPor(m[1].toUpperCase())) ? { c: m[1].toUpperCase(), s: m[2] || "" } : null; };
const FIC={ctx:'<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',lei:'<path d="M7 3h10a2 2 0 012 2v16l-3-2-2 2-2-2-2 2-2-2-3 2V5a2 2 0 012-2zM9 8h6M9 12h6"/>',tra:'<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>',peg:'<path d="M12 4l9 16H3zM12 10v4M12 17.200v.1"/>',mac:'<path d="M9 18h6M10 21h4M8.500 15c-2-1.500-3-3.200-3-5.500a6.500 6.500 0 0113 0c0 2.300-1 4-3 5.500z"/>',num:'<path d="M5 9h14M4 15h14M10 4L8 20M16 4l-2 16"/>',qst:'<path d="M4 20l1-4L16 5l3 3L8 19zM13 8l3 3"/>'};
const fico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${FIC[k]||""}</svg>`;
let fichaSel = null, fichaAlvo = "", fichaErro = "", fichaQ = 0, fichaIndo = ""; const fichaD = {};
async function fichaBusca(c) {
  if (fichaIndo === c) return; fichaIndo = c;
  try { fichaD[c] = await jget(arqFicha(matPor(c))); } catch (e) { fichaErro = c; }
  fichaIndo = ""; if (view.startsWith("ficha-") && fichaSel === c && !play) render();
}
/* texto da ficha: tudo escapado, menos as marcas permitidas */
const ftxt = x => esc(x).replace(/&lt;(\/?(?:b|i|u|s|sup|sub|mark))&gt;/g, "<$1>").replace(/&lt;a (\S+?)&gt;([\s\S]*?)&lt;\/a&gt;/g, (_, h, t) => /^#quiz-[\w-]+$/.test(h) ? `<a class="btn main" href="${h}">${t}</a>` : url(h) ? `<a href="${h}" target="_blank" rel="noopener">${t}</a>` : t);
const fpar=x=>x.split(/(?=☐)/).length>2?x.split(/(?=☐)/).filter(y=>y.trim()).map(y=>`<p class="pc">${ftxt(y.trim())}</p>`).join(""):`<p${/^(<[bi]>)?•/.test(x)?' class="pt1"':/^\d+\. /.test(x)?' class="pn"':""}>${ftxt(x)}</p>`;
const fcanoa = () => VISUAL.canoa ? VISUAL.canoa.replaceAll("cps", "cpf" + ++fichaQ) : "";
/* "Consigo explicar sem olhar?": cada item vira uma caixinha que dá para marcar; fica em D.consigo = {código: [textos marcados]}, no aparelho e no backup. A marca vai pelo texto do item, então sobrevive se a ficha mudar de ordem.
   "Questões para resolver depois desta ficha": a setinha abre e recolhe tudo o que vem embaixo, botão do quiz incluído; o aparelho lembra se ficou fechada (central-estudos:questoes = "fecha"), para todas as fichas. Começa aberta. */
const ckLe=()=>D.consigo||{};
const qsFecha=()=>{try{return localStorage.getItem("central-estudos:questoes")==="fecha"}catch(e){return false}};
const ckTxt=x=>String(x).replace(/<[^>]+>/g,"").replace(/^☐\s*/,"").trim();
function fConsigo(cod,b){const ok=new Set(ckLe()[cod]||[]),its=b.p.flatMap(x=>x.split(/(?=☐)/)).map(x=>x.trim()).filter(x=>x.replace(/☐/g,"").trim());
  return`<div class="fbx k-qst fck"><span class="lfk">${fico("qst")}${esc(b.k)}</span>${its.map(x=>{const t=ckTxt(x);return`<p class="pc ck"><label><input type="checkbox" data-ck="${esc(t)}"${ok.has(t)?" checked":""}><span>${ftxt(x.replace(/^☐\s*/,""))}</span></label></p>`}).join("")}</div>`}
const fQuest=b=>`<details class="fbx k-qst fqs" data-qs${qsFecha()?"":" open"}><summary><span class="lfk">${fico("qst")}${esc(b.k)}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 1.500L8.500 6l-5 4.500"/></svg></summary>${b.p.map(fpar).join("")}</details>`;
const ONDA=`<i class="onda" aria-hidden="true"><svg width="1880" height="12"><path d="M-20 6q10-6 20 0${"t20 0".repeat(95)}"/></svg></i>`;
let oIO=null;
function ondas(){
  oIO?.disconnect();if(!("IntersectionObserver"in window))return;
  oIO=new IntersectionObserver(l=>{for(const e of l)e.target.classList.toggle("on",e.isIntersecting)});for(const o of app.querySelectorAll(".onda"))oIO.observe(o);
}
addEventListener("visibilitychange",()=>document.documentElement.classList.toggle("fora",document.hidden));
/* o rio do topo: margem de casa à esquerda, trapiche com açaizeiro à direita. A canoa vai de --x 0 a 1 com a leitura; em 1 encosta, a lamparina acende e tem festa pequena (classe chegou). */
const FMARG=`<svg class="marg" viewBox="0 0 46 30" aria-hidden="true"><path d="M0 8c12-2 20 3 28 9 5 4 10 5 16 6v7H0z" fill="#2C5A3C"/><path d="M0 14c10-1 18 4 26 10 3 2 6 3 9 3v3H0z" fill="#1E422B"/></svg>`;
const FTRAP=`<svg class="trap" viewBox="0 0 80 64" aria-hidden="true"><path d="M80 34c-10-1-17 3-22 9-3 4-6 6-10 7v14h32z" fill="#2C5A3C"/><path d="M80 44c-8-1-13 3-17 8-2 3-4 4-7 5v7h24z" fill="#1E422B"/><path d="M68 42c1-10 0-18-2-26" fill="none" stroke="#C9A27A" stroke-width="2.200" stroke-linecap="round"/><g fill="none" stroke="#4E9A62" stroke-width="2.200" stroke-linecap="round"><path d="M66 16c-5-5-11-5-15-1M66 16c-3-6-8-9-13-8M66 16c1-6 5-10 10-10M66 16c5-4 10-3 13 1M66 16c4 0 8 4 9 9M66 16c-5 0-9 3-10 8"/></g><g stroke="#7A4A22" stroke-width="3" stroke-linecap="round"><path d="M9 46v15M25 46v16M41 46v14"/></g><path d="M3 41h50v5H3z" rx="1" fill="#C98A3A"/><path d="M3 46h50" stroke="#8A5524" stroke-width="1.600"/><path d="M14 41v5M25 41v5M36 41v5M46 41v5" stroke="#8A5524" stroke-width="1.200"/><path d="M41 41V22h-6" fill="none" stroke="#7A4A22" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/><circle class="luz" cx="34" cy="28" r="10" fill="#FFC94D" fill-opacity=".45"/><path d="M34 22v3M31 25h6l-1 7h-4z" fill="#FFC94D" stroke="#FFE3A3" stroke-width="1"/></svg>`;
const FCONF=`<div class="fconf" aria-hidden="true">${[[-34,-26,"#FFC94D"],[-20,-38,"#F0A02C"],[-6,-34,"#6FA8DC"],[10,-40,"#FFE3A3"],[24,-28,"#E58AC8"],[34,-16,"#FFC94D"],[-44,-12,"#6FA8DC"],[-12,-22,"#E58AC8"],[16,-20,"#FFC94D"]].map(([a,b,c],i)=>`<b style="--a:${a}px;--b:${b}px;--c:${c};--d:${i*50}ms"></b>`).join("")}</div>`;
let fY=0,fPara=0;
/* mostra ou esconde a linha dos botões; `fPara` segura a detecção enquanto a página vai sozinha para uma seção */
function fichaTopo(some){const b=app.querySelector(".fbar");if(!b||some&&b.hasAttribute("data-ab"))return;b.classList.toggle("some",some)}
function fichaDirecao(){
  const y=window.scrollY,b=app.querySelector(".fbar");if(!b)return;const d=y-fY;
  if(y<b.parentNode.offsetTop+90){fichaTopo(false);fY=y;return}
  if(performance.now()<fPara){fY=y;return}if(Math.abs(d)<10)return;fY=y;fichaTopo(d>0);
}
app.addEventListener("click",e=>{if(e.target.closest?.("#frio"))fichaTopo(false)});
app.addEventListener("focusin",e=>{if(e.target.closest?.(".fbt")&&e.target.matches(":focus-visible"))fichaTopo(false)});
function fichaHTML(d){
  const li=l=>`<ul class="lfi">${l.map(([i,c,n])=>`<li><button data-fsec="${esc(i)}"><b>${esc(c?c.split("-")[1]:"•")}</b><span>${esc(n)}</span><i data-li="${esc(c)}"></i></button></li>`).join("")}</ul>`,m=matPor(d.codigo)||{};
  const CAB={CONTEXTO:"ctx","LEI SECA":"lei","TRADUÇÃO":"tra",PEGADINHA:"peg",MACETE:"mac",PRAZOS:"num"};
  /* tabela de duas colunas com palavra comprida demais para o celular também vira cartões na tela estreita */
  const lon=(b,i)=>Math.max(0,...[b.h,...b.r].map(l=>Math.max(...ftxt(l[i]||"").replace(/<[^>]+>|&\w+;/g,"_").split(/[\s-]+/).map(w=>w.replace(/_/g,"").length))));
  /* tabela de células curtas (números, exemplo de banco de dados) cabe como tabela mesmo no celular */
  const cur=b=>b.h.length>2&&b.r.every(l=>l.every(x=>ftxt(x).replace(/<[^>]+>/g,"").length<15))&&b.h.reduce((t,_,i)=>t+Math.max(lon(b,i),...b.r.map(l=>ftxt(l[i]||"").replace(/<[^>]+>/g,"").length)),0)*8.6+b.h.length*14<=286;
  /* tabela dobrada (Atalho, Ação, Atalho, Ação) vira uma só de duas colunas, na mesma ordem de leitura */
  const tb=b0=>{const b=b0.h.length===4&&b0.h[0]===b0.h[2]&&b0.h[1]===b0.h[3]?{...b0,h:b0.h.slice(0,2),r:b0.r.flatMap(l=>[l.slice(0,2),l.slice(2)]).filter(l=>l.some(x=>x))}:b0;return`<table class="lft ${b.c==="lei"?"lei":"az"+(cur(b)?" c":b.h.length>2||lon(b,0)+lon(b,1)>27?" n":"")}"><thead><tr>${b.h.map((x,i)=>`<th${b.c==="lei"?` class="k-${i?"tra":"lei"}"`:""} scope="col">${b.c==="lei"?`<span class="lfk">${fico(i?"tra":"lei")}${esc(x)}</span>`:esc(x)}</th>`).join("")}</tr></thead><tbody>${b.r.map(l=>`<tr>${l.map((x,i)=>`<td${b.c==="lei"?` class="k-${i?"tra":"lei"}"`:""} data-l="${esc(b.h[i]||"")}">${ftxt(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`};
  const bl=b=>b.t==="cx"&&/^CONSIGO EXPLICAR/i.test(b.k||"")?fConsigo(d.codigo,b):b.t==="cx"&&/^QUEST(Õ|O)ES PARA RESOLVER/i.test(b.k||"")?fQuest(b):b.t==="cx"?`<div class="fbx k-${/^\w+$/.test(b.c)?b.c:"qst"}">${b.k?`<span class="lfk">${fico(b.c)}${esc(b.k)}</span>`:""}${b.p.map(fpar).join("")}</div>`
    :b.t==="tb"?tb(b):b.t==="h"?(()=>{const[c,n]=b.x.includes(" | ")?b.x.split(" | "):["",b.x];return`<h2 class="lfs" data-fs="${esc(b.i)}" tabindex="-1">${ONDA}${c?`<span>${esc(c)}</span>`:""}${esc(n)}</h2>${c?`<div data-fora data-fe="${esc(c)}"></div>`:""}`})()
    :b.t==="h2"||b.t==="h3"?`<h3 class="lfh">${esc(b.x)}</h3>`:b.t==="rod"?`<p class="frd">${ftxt(b.x)}</p>`
    :b.t==="leg"?`<div class="fleg"><span>LEGENDA:</span>${[...String(d.legenda||"").matchAll(/[🟦🟨■🟥🟩🟪]\s*([^🟦🟨■🟥🟩🟪]+)/gu)].map(([,x])=>`<span class="lfk k-${CAB[x.trim()]||"qst"}">${fico(CAB[x.trim()])}${esc(x.trim())}</span>`).join("")}</div>`:"";
  let corpo="",ps="";for(const b of d.blocos){if(b.t==="p"){ps+=fpar(b.x);continue}if(ps){corpo+=`<div class="ftx">${ps}</div>`;ps=""}corpo+=bl(b);
    if(b.t==="leg")corpo+=`<details class="ftx fnes" data-fora><summary><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.500 1.500L8.500 6l-5 4.500"/></svg><b>Nesta ficha</b><span id="fpartes">${d.secoes.length} partes</span></summary>${li(d.secoes)}</details><button type="button" class="btn main fouvb" id="fouvt" data-fora>${fou("fone")}Ouvir a ficha</button><p class="gdica" id="gdica" data-fora hidden>${gic("lapis")}Segure o dedo num trecho do texto para grifar ou anotar.</p>`}
  if(ps)corpo+=`<div class="ftx">${ps}</div>`;
  const cod=d.codigo,topo=String(d.topo||"").replace(new RegExp("\\s*\\|\\s*"+cod+"$"),""),tit=String(d.titulo||"").replace(new RegExp("^"+cod+"\\s*\\|?\\s*"),""),qz=LISTA.filter(q=>base(q.id)===cod).map(q=>q.id)[0];
  return`<div class="fbar" data-fora><div class="fbt"><button id="fvolta" aria-label="Voltar">‹ Voltar</button><button id="fouv" aria-label="Ouvir a partir daqui">${fou("fone")}Ouvir</button><button id="fsecs" aria-expanded="false" aria-controls="flista">Seções</button></div><div class="frio" id="frio"><span id="fonde"></span><div class="onds"></div>${FMARG}${FTRAP}<div class="fcam"><i></i><div class="cn">${fcanoa()}</div></div>${FCONF}</div><div id="flista" hidden><ul class="lfi"><li><button data-fsec="topo"><b>↑</b><span>Começo da ficha</span></button></li><li><button data-gl hidden><b>${gic("lapis")}</b><span>Meus grifos (<i></i>)</span></button></li></ul><hr style="border:0;border-top:1px solid var(--line);margin:0">${li(d.secoes)}${zapFicha(d, `class="zapm"`)}</div><div class="fcont" id="fcont" hidden><span></span><button data-fsec="topo">Ir para o começo</button></div></div>
  <article class="lfx" data-ficha="${esc(cod)}"><div class="fcapa"><div class="sol"></div><div class="mata"></div><div class="agua"></div><div class="tp"><span class="tag">${esc(cod)}</span><span>${esc(topo)}</span></div><h2>${esc(tit)}</h2>${(d.meta||[]).map(x=>`<p>${esc(x)}</p>`).join("")}${fcanoa()}</div>
  ${corpo}</article>
  <div class="card" style="margin-top:18px" data-fora><h2>Terminou a leitura?</h2><div class="row rb" style="margin-top:0">${qz?`<a class="btn main" href="#quiz-${esc(qz.toLowerCase())}">Fazer o quiz ${esc(qz)}</a>`:""}${url(m.mapa)?`<a class="btn" href="${esc(m.mapa)}" target="_blank" rel="noopener">Abrir mapa</a>`:""}<button class="btn" data-gl hidden>Meus grifos (<i></i>)</button></div>${d.drive?`<p class="muted" style="margin:10px 0 0">Ficha atualizada em ${br(d.drive)}.</p>`:""}${ZAP?`<p class="zap">${zapFicha(d)}</p>`:""}</div>`;
}
function fichaMenu(ab) { const b = app.querySelector(".fbar"); if (!b) return; b.toggleAttribute("data-ab", ab); document.getElementById("flista").hidden = !ab; document.getElementById("fsecs").setAttribute("aria-expanded", ab); }
/* botão que leva de uma questão errada à seção da ficha: só quando a questão diz a seção e a ficha abre aqui */
const lerSec = x => { const m = String(x || "").toUpperCase().match(/^([A-Z]+\d+)-(S\d+)$/); return m && arqFicha(matPor(m[1])) ? `<a class="btn ler" href="${linkFicha(m[1], m[2])}">Ler na ficha (${m[2]})</a>` : ""; };
/* erros da ficha: vêm do caderno deste aparelho. Conta só erro de verdade (acerto no chute fica de fora). Vermelho: ainda não acertou ao refazer. Verde: acertou na última revisão e segue no caderno. Revisão concluída: some.
   Refazer daqui é treino: não muda data nem fila, porque a resposta está na própria ficha. */
const erroJa = e => revDe(e).etapa > 0;
function errosDaSecao(cod) {
  const m = new Map();
  for (const e of D.erros) { if (!ativo(e) || String(e.codigo || "").trim().toUpperCase() !== cod || e.tipo === "acerto no chute") continue; const k = chaveErro(e), v = m.get(k); if (!v || (erroJa(v) && !erroJa(e))) m.set(k, e); }
  return [...m.values()].sort((a, b) => erroJa(a) - erroJa(b) || ((a.data || "") < (b.data || "") ? 1 : -1));
}
const SETA = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1.5L8.5 6l-5 4.5"/></svg>';
function fichaErros(d) {
  let com = 0;
  for (const [, c] of d.secoes) {
    if (!c) continue;
    const l = errosDaSecao(c), ja = l.length && l.every(erroJa); if (l.length) com++;
    for (const x of app.querySelectorAll(`[data-li="${c}"]`)) { x.className = l.length ? "le" + (ja ? " ja" : "") : ""; x.style.fontStyle = "normal"; x.textContent = l.length ? (ja ? "já acertou" : "errou") : ""; }
    const el = app.querySelector(`[data-fe="${c}"]`); if (!el) continue;
    el.innerHTML = l.length ? `<details class="lfe ${ja ? "ja" : ""}"><summary><span class="le">${ja ? "Já acertou ao refazer" : "Você errou aqui"}</span><span>${[...new Set(l.map(e => e.assunto).filter(Boolean))].map(esc).join(", ")}</span>${SETA}</summary><div>${l.map(e => `<div class="um1"><p><b>${esc(e.enunciado || e.assunto || "")}</b></p><p>Você marcou: ${esc(e.marquei || "-")}</p>${itemDoErro(e).flash ? `<p>Certo: ${esc(e.certo || "-")}</p>${e.explicacao ? `<p>Por quê: ${esc(e.explicacao)}</p>` : ""}` : `<button class="btn main" data-ferro="${esc(e.id)}">Refazer esta questão</button>`}</div>`).join("")}</div></details>` : "";
  }
  const p = document.getElementById("fpartes"); if (p) p.textContent = d.secoes.length + " partes" + (com ? " · " + com + " com erro" : "");
}
function fichaRefaz(id) {
  const e = D.erros.find(x => x.id === id), it = e && itemDoErro(e); if (!it || it.flash) return;
  const { erroId, ...q } = it, y = scrollY; fichaGuarda(true);
  abre({ ...sessaoAvulsa("Erro da ficha", "refazer", [q]), yFicha: y });
}
/* continuar de onde parou: D.leituras[código] = {s: seção, n: quantos blocos depois do título dela, f: quanto do bloco já passou, em}. Quem chega ao fim recomeça do começo ({fim: true}).
   Salva ao parar de rolar, no máximo a cada 8 segundos, e ao sair. */
let aT = null, aEm = 0, aPend = null;
const lendo = () => view.startsWith("ficha-") && !play;
const fichaBlocos=()=>[...(app.querySelector("[data-ficha]")?.children||[])].filter(x=>!x.dataset.fe);
function fichaLugar(){
  const a=app.querySelector("[data-ficha]");if(!a)return null;if(a.getBoundingClientRect().bottom<innerHeight*1.15)return{fim:true};
  let sec="",n=0;for(const b of fichaBlocos()){if(b.dataset.fs){sec=b.dataset.fs;n=0}else n++;const r=b.getBoundingClientRect();if(r.bottom>72)return sec?{s:sec,n,f:Math.round(Math.min(1,Math.max(0,(72-r.top)/r.height))*100)/100}:{s:""}}
  return{fim:true};
}
function fichaAnota() {
  clearTimeout(aT);
  aT = setTimeout(() => {
    const l = lendo() && fichaLugar(); if (!l) return; aPend = [fichaSel, l];
    if (Date.now() - aEm > 8000) fichaGuarda(); else aT = setTimeout(() => fichaGuarda(), 8000 - (Date.now() - aEm));
  }, 900);
}
function fichaGuarda(ja) {
  clearTimeout(aT);
  if (ja && lendo() && !fichaAlvo && fichaSel) { const l = fichaLugar(); if (l) aPend = [fichaSel, l]; }
  if (!aPend) return; const [c, l] = aPend, v = D.leituras[c]; aPend = null;
  if (!v && !l.s && !l.fim) return;
  if (v && v.s === l.s && v.n === l.n && v.f === l.f && !!v.fim === !!l.fim) return;
  aEm = Date.now(); D.leituras[c] = { ...l, em: new Date().toISOString() }; salva();
}
document.addEventListener("visibilitychange", () => { if (document.hidden && lendo()) fichaGuarda(true); });
addEventListener("pagehide", () => { if (lendo()) fichaGuarda(true); });
let fcT = null;
function fichaCont(t) { const e = document.getElementById("fcont"); clearTimeout(fcT); if (!e) return; e.hidden = !t; if (t) { e.firstElementChild.textContent = t; fcT = setTimeout(() => fichaCont(""), 9000); } }
function fichaRetoma(c) {
  const l = D.leituras[c]; if (!l || !l.s || l.fim) return;
  const bs = fichaBlocos(), i = bs.findIndex(b => b.dataset.fs === l.s); if (i < 0) return;
  let b = bs[i]; for (let k = 1; k <= (+l.n || 0) && bs[i + k] && !bs[i + k].dataset.fs; k++) b = bs[i + k];
  const r = b.getBoundingClientRect(); scrollTo({ top: Math.max(0, scrollY + r.top + r.height * (+l.f || 0) - (b.dataset.fs ? 74 : 78)) });
  const s = fichaD[c].secoes.find(y => y[0] === l.s); fichaCont("Você parou aqui" + (s && s[1] ? " (" + s[1].split("-")[1] + ")" : "") + ".");
}
let fT = 0;
function fichaRola(){
  fT=0;const r=document.getElementById("frio"),a=app.querySelector("[data-ficha]");if(!r||!a||!lendo())return;
  const c=a.getBoundingClientRect(),tot=c.height-innerHeight+70,x=tot>0?Math.min(1,Math.max(0,-(c.top-60)/tot)):1;r.style.setProperty("--x",x.toFixed(4));fichaDirecao();const fim=tot>0&&x>.995;if(fim||x<.97)r.classList.toggle("chegou",fim);
  let n=null;for(const h of a.querySelectorAll("[data-fs]")){if(h.getBoundingClientRect().top<120)n=h.dataset.fs;else break}
  const s=(fichaD[fichaSel]?.secoes||[]).find(y=>y[0]===n),t=s?(s[1]?s[1].split("-")[1]+" · ":"")+s[2]:fichaSel+" · começo",ch=r.classList.contains("chegou"),o=document.getElementById("fonde");const tt=ch?"Chegou! Ficha lida até o fim.":t;if(o.textContent!==tt)o.textContent=tt;
}
addEventListener("scroll", () => { if (lendo()) { if (!fT) fT = requestAnimationFrame(fichaRola); fichaAnota(); } }, { passive: true });
addEventListener("resize", () => { if (lendo()) fichaRola(); });
document.addEventListener("pointerdown", e => { if (lendo() && !e.target.closest?.("#flista,#fsecs")) fichaMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && lendo()) fichaMenu(false); });
function fichaVai(i) {
  fichaMenu(false); fichaCont("");
  if (i === "topo") { scrollTo({ top: 0 }); fichaRola(); return true; }
  const h = [...app.querySelectorAll("[data-fs]")].find(x => x.dataset.fs === i); if (h) { fPara = performance.now() + 700; fichaTopo(true); h.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
  fichaRola(); return !!h;
}
/* ---------- ouvir a ficha ----------
   Lê em voz alta o que está na tela, a partir do ponto em que a pessoa está, um trecho de cada vez, marcando o parágrafo ou a linha da tabela.
   Voz: só as do próprio aparelho (speechSynthesis), que não gastam nada. Sem escolha da pessoa, vale a que parece mais natural (vozNota); se a escolhida não responder, tenta a seguinte sozinha.
   Não lê legenda, lista de questões nem rodapé. Pausar = calar e recomeçar no mesmo trecho, porque a pausa do aparelho falha em celular. Velocidade e voz ficam no aparelho (central-estudos:voz-vel e central-estudos:voz). */
const le=k=>{try{return localStorage.getItem(k)}catch(e){return null}},guarda=(k,x)=>{try{localStorage.setItem(k,x)}catch(e){}};
const SV=window.speechSynthesis,VELS=[.8,1,1.2,1.5,1.75,2,2.5],FOU={play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pausa:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',volta:'<path d="M18 6l-8 6 8 6zM6 6v12"/>',vai:'<path d="M6 6l8 6-8 6zM18 6v12"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',fone:'<path d="M4 15v-3a8 8 0 0116 0v3M4 15a2 2 0 012-2h1v6H6a2 2 0 01-2-2zM20 15a2 2 0 00-2-2h-1v6h1a2 2 0 002-2z"/>'};
const fou=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${FOU[k]}</svg>`,ovEl=document.getElementById("fala");
let ov=null; /* {c: ficha, it: [{e: elemento, t: trechos}], i, k: trecho, on, vez, av: aviso, aj: ajustes abertos} */
const vel=()=>{const v=+le("central-estudos:voz-vel");return VELS.includes(v)?v:1};
/* números romanos de inciso, título e anexo viram número; siglas (CF, LC, CC) ficam, porque só valem I, V, X e L */
const rom=s=>{const V={I:1,V:5,X:10,L:50};let n=0;for(let i=0;i<s.length;i++)n+=V[s[i]]<(V[s[i+1]]||0)?-V[s[i]]:V[s[i]];return n};
const ROM="(?:XL|L?X{0,3})(?:IX|IV|V?I{0,3})";
function vozTxt(x){
  return String(x).replace(/\s+/g," ").replace(/[▶✔█☐•]/g," ").replace(/→/g,", ").replace(/×/g," vezes ").replace(/÷/g," dividido por ").replace(/(\d) ?= ?/g,"$1 é igual a ").replace(/√/g," raiz de ").replace(/ [|·] /g,", ")
    .replace(/§§/g,"parágrafos").replace(/§/g,"parágrafo").replace(/\barts\. ?/gi,"artigos ").replace(/\bart\. ?/gi,"artigo ").replace(/\bincs?\. ?/gi,"inciso ").replace(/\bex\.: ?/gi,"exemplo: ").replace(/\bobs\.: ?/gi,"Observação: ").replace(/\bp\. ex\.,? ?/gi,"por exemplo, ").replace(/\bc\/c\b/g,"combinado com").replace(/\be\/ou\b/g,"e, ou").replace(/\bn\. ?º ?(?=\d)/g,"número ").replace(/\bnº ?(?=\d)/g,"número ")
    .replace(/(\d)\/((?:19|20)\d\d)\b/g,"$1 de $2").replace(/\bCF\/(\d\d)\b/g,"CF de $1").replace(/(\d+)\/(\d+)(?=\D|$)/g,"$1 barra $2")
    .replace(new RegExp(`((?:incisos?|t[íi]tulo|cap[íi]tulo|se[çc][ãa]o|anexo|parte)\\s+)(${ROM})(?![\\wÀ-ú])`,"gi"),(m,a,r)=>r&&r===r.toUpperCase()?a+rom(r):m)
    .replace(new RegExp(`^(${ROM})(?=$|[ ,.)-])(?! ?[a-zà-ú])`),m=>m?rom(m)+"":m)
    .replace(new RegExp(`(^|[\\s,("])(${ROM})(?=$|[\\s,.;:)"-])`,"g"),(m,a,r)=>r.length>1?a+rom(r):m)
    .replace(/["“”]/g,"").replace(/\s+([,.;:])/g,"$1").replace(/\s+/g," ").trim();
}
/* corta em trechos curtos: o aparelho pode calar no meio de uma fala comprida */
function trechos(t,max=210){
  const o=[];let a="";const poe=s=>{if(a&&(a+" "+s).length>max){o.push(a);a=s}else a=a?a+" "+s:s};
  for(const f of t.split(/(?<=[.!?;:])\s+/)){if(f.length<=max){poe(f);continue}for(const p of f.split(/(?<=,)\s+/)){if(p.length<=max)poe(p);else for(const q of p.split(" "))poe(q)}}
  if(a)o.push(a);return o.filter(x=>/[\wÀ-ú]/.test(x));
}
const fimF=t=>/[.!?;:]$/.test(t)?t:t+".",cab=x=>String(x||"").replace(/\s*\(.*?\)/g,"").toLowerCase().replace(/^./,c=>c.toUpperCase());
function ouveItens(){
  const it=[],poe=(e,t)=>{const l=trechos(vozTxt(t));if(l.length)it.push({e,t:l})};
  for(const b of fichaBlocos()){
    if(b.matches(".fcapa,.fleg,.frd,.k-qst,[data-fora]"))continue;
    if(b.matches(".lfs")){const s=b.querySelector("span"),n=[...b.childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join(" "),m=s?.textContent.match(/-S(\d+)$/);poe(b,(m?"Seção "+m[1]+". ":"")+fimF(n.trim()))}
    else if(b.matches("h3"))poe(b,fimF(b.textContent));
    else if(b.matches("table"))for(const r of b.tBodies[0].rows){const c=[...r.cells].map(x=>[cab(x.dataset.l),x.textContent.trim()]).filter(x=>x[1]&&x[1]!=="-"),lei=b.classList.contains("lei");poe(r,c.map(([h,x],i)=>lei?(i?"Tradução: ":"Lei seca: ")+fimF(x):c.length>2&&i&&h?h+": "+fimF(x):i||c.length<2?fimF(x):x+":").join(" "))}
    else{let k=b.querySelector(":scope>.lfk")?.textContent.trim();for(const p of b.querySelectorAll("p")){if(p.querySelector("a.btn"))continue;poe(p,(k?cab(k)+". ":"")+p.textContent);k=""}}
  }
  return it;
}
/* nota da voz: quanto maior, mais natural. Vozes "natural", "neural" ou "aprimorada" primeiro; depois as que falam pela internet; por último as simples do aparelho. */
const vozNota=v=>(/natural|neural|premium|enhanced|aprimorad|melhorad|wavenet|studio|siri/i.test(v.name+" "+v.voiceURI)?8:0)+(!v.localService||/network|online/i.test(v.name+v.voiceURI)?3:0)+(/google/i.test(v.name)?1:0)-(/espeak|compact|eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(v.name+v.voiceURI)?6:0)+(/^pt[-_]BR/i.test(v.lang)?20:0);
const vozId=v=>v.voiceURI||v.name,vozRuim=new Set();let vozTeto=9;
/* todas as vozes em português, sem repetir, da mais natural para a mais simples */
function vozes(){let l=[];try{l=SV.getVoices()}catch(e){}const p=new Map();for(const v of l)if(/^pt([-_]|$)/i.test(v.lang)&&!p.has(vozId(v)))p.set(vozId(v),v);return{tem:l.length>0,l:[...p.values()].map((v,i)=>[v,i]).sort((a,b)=>vozNota(b[0])-vozNota(a[0])||a[1]-b[1]).map(x=>x[0])}}
function vozPt(){const{tem,l}=vozes(),q=le("central-estudos:voz"),ok=l.filter(v=>!vozRuim.has(vozId(v))),s=ok.length?ok:l;return{tem,v:s.find(v=>vozId(v)===q)||s[0]||null}}
/* nome para a tela: tira a marca e o idioma; código de voz (pt-br-x-afs-network) vira "Voz AFS" */
function vozNome(v,i){const m=String(v.name).match(/-x-([a-z]+)/i);let n=m?"Voz "+m[1].toUpperCase():String(v.name).replace(/\b(google|microsoft|online|natural)\b|\(.*?\)|- .*$/gi,"").replace(/\s+/g," ").trim();if(!n||/^(portugu[eê]s?|portuguese)?( do)?( brasil| brazil| portugal)?$/i.test(n)||/^pt[-_]/i.test(n))n="Voz "+(i+1);return n}
const vozObs=(v,i,l)=>[/^pt[-_]BR/i.test(v.lang)?"":"de Portugal",i===0&&l.length>1?"a mais natural daqui":"",!v.localService||/network|online/i.test(v.name+v.voiceURI)?"usa internet":""].filter(Boolean).join(", ");
/* devolve "fim", "mudo" (não respondeu), "sem" (não dá aqui) ou "sempt" */
function falaUma(t,v,ve){return new Promise(ok=>{
  let u,feito=false,ini=false,tm;const f=r=>{if(feito)return;feito=true;clearTimeout(tm);ok(r)};
  try{u=new SpeechSynthesisUtterance(t);u.lang=v?.lang?.replace("_","-")||"pt-BR";if(v)u.voice=v;u.rate=ve;u.onstart=()=>{ini=true;clearTimeout(tm);tm=setTimeout(()=>f("fim"),8000+t.length*220/ve)};u.onend=()=>f(ini?"fim":"mudo");u.onerror=e=>f(e.error==="interrupted"||e.error==="canceled"?"fim":ini&&e.error!=="network"?"fim":"mudo");
    if(ov)ov.u=u;tm=setTimeout(()=>{if(!ini)f("mudo")},5000);SV.speak(u)}catch(e){f("mudo")}
})}
async function falaAp(t){
  if(!SV||!window.SpeechSynthesisUtterance)return"sem";const me=ov,n=me?.vez;
  for(let k=0;k<4;k++){
    const{tem,v}=vozPt();if(tem&&!v)return"sempt";const ve=Math.min(vel(),vozTeto),r=await falaUma(t,v,ve);
    if(r!=="mudo"||ov!==me||me?.vez!==n)return r;try{SV.cancel()}catch(e){}
    if(ve>2){vozTeto=2;aviso("Esta voz só vai até 2x.");continue}
    if(v&&vozes().l.some(x=>x!==v&&!vozRuim.has(vozId(x)))){vozRuim.add(vozId(v));continue}
    return r}
  return"mudo";
}
const cala=()=>{try{SV?.cancel()}catch(e){}};
function ouve(de){
  if(!lendo())return;const it=ouveItens();if(!it.length)return;
  let i=0;if(de)i=it.findIndex(x=>x.e===de);else {const y=(app.querySelector(".fbar")?.getBoundingClientRect().bottom||66)+14;i=it.findIndex(x=>x.e.getBoundingClientRect().bottom>y)}
  cala();ov={c:fichaSel,it,i:Math.max(0,i),k:0,on:true,vez:(ov?.vez||0)+1,zero:0,av:""};ouveVai();
}
async function ouveVai(){
  const me=ov,n=++me.vez;me.on=true;me.av="";let ult=-1;try{ovTrava=await navigator.wakeLock?.request("screen")}catch(e){}
  while(ov===me&&me.on&&me.vez===n){
    const x=me.it[me.i];if(!x){ouveFim();aviso("Fim da leitura.");return}
    if(ult!==me.i){ouveMarca();ult=me.i}ouvePinta();
    const t0=performance.now(),r=await falaAp(x.t[me.k]);
    if(ov!==me||me.vez!==n||!me.on)return;
    if(r!=="fim"||performance.now()-t0<25&&++me.zero>8){me.on=false;solta();me.av=r;ouvePinta();return}
    if(performance.now()-t0>=25)me.zero=0;
    if(++me.k>=x.t.length){me.k=0;me.i++}
  }
}
let ovTrava=null;const solta=()=>{try{ovTrava?.release()?.catch?.(()=>{})}catch(e){}ovTrava=null};
function ouvePausa(){if(!ov)return;if(ov.on){ov.on=false;ov.vez++;cala();solta();ouvePinta()}else{cala();ouveVai()}}
function ouvePula(d){if(!ov)return;const on=ov.on;ov.vez++;ov.i=Math.max(0,Math.min(ov.it.length-1,d<0&&ov.k>0?ov.i:ov.i+d));ov.k=0;cala();if(on)ouveVai();else{ouveMarca();ouvePinta()}}
function ouveFim(){if(!ov)return;ov.vez++;ov=null;cala();solta();for(const x of app.querySelectorAll(".ouvindo"))x.classList.remove("ouvindo");ovEl.hidden=true;ovEl.innerHTML="";document.body.classList.remove("comvoz")}
/* acompanha a leitura na tela só se a pessoa não rolou para outro lugar */
function ouveMarca(){
  const e=ov.it[ov.i]?.e,a=app.querySelector(".ouvindo");if(!e)return;const r0=a?.getBoundingClientRect(),perto=!a||r0.bottom>-40&&r0.top<innerHeight+40;a?.classList.remove("ouvindo");e.classList.add("ouvindo");
  const r=e.getBoundingClientRect();if(perto&&(r.top<74||r.bottom>innerHeight-110))window.scrollTo({top:Math.max(0,window.scrollY+r.top-90),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}
const VOZDICA="Para ter outras vozes no Android: Configurações, procure por \"texto para voz\", abra a engrenagem do motor de voz e baixe as vozes de Português (Brasil).";
const OVA={sem:"A voz deste aparelho não funciona aqui dentro.",mudo:"A voz deste aparelho não respondeu.",sempt:"Este aparelho não tem voz em português instalada."};
function ouvePinta(){
  if(!ov)return;ovEl.hidden=false;document.body.classList.add("comvoz");
  const x=ov.it[ov.i];let s="";for(let i=ov.i;i>=0;i--){const m=ov.it[i].e.matches(".lfs")&&ov.it[i].e.querySelector("span")?.textContent.match(/-(S\d+)$/);if(m){s=m[1];break}}
  if(ov.av){const h=`<div class="fav" role="alert"><p><b>${OVA[ov.av]||OVA.mudo}</b></p><p>${VOZDICA}</p><div class="row"><button class="btn main" data-ov="denovo">Tentar de novo</button><button class="btn" data-ov="x">Fechar</button></div></div>`;if(ovEl.innerHTML!==h)ovEl.innerHTML=h;return}
  const f=document.activeElement?.closest?.("#fala [data-ov]")?.dataset.ov,v=String(vel()).replace(".",",")+"x";
  const rot=`${s?`<em>${ov.on?"Lendo":"Pausado"} · </em>${s}`:ov.on?"Lendo":"Pausado"}<small>${ov.i+1} de ${ov.it.length}</small>`,vs=ov.aj?vozes().l:[],at0=vozPt().v,sig=[ov.on,ov.aj,v,at0&&vozId(at0),vs.length].join("|"),ro=ovEl.querySelector(".fpl>span");if(ro&&ovEl.dataset.sig===sig){ro.innerHTML=rot;return}ovEl.dataset.sig=sig;const at=ov.aj&&vozPt().v;
  ovEl.innerHTML=(ov.aj?`<div class="faj"><h3>Velocidade</h3><div class="fvl" role="group" aria-label="Velocidade">${VELS.map(x=>`<button data-ov="vl${x}" aria-pressed="${x===vel()}">${String(x).replace(".",",")}x</button>`).join("")}</div>${vel()>2?`<p class="nt">Algumas vozes só vão até 2x.</p>`:""}<h3>Voz</h3>${vs.length?`<div class="fvz" role="group" aria-label="Voz">${vs.map((x,i)=>`<button data-ov="vz${i}" aria-pressed="${x===at}"><b>${esc(vozNome(x,i))}</b><small>${esc(vozObs(x,i,vs))}</small></button>`).join("")}</div>`:""}<details class="nt" ${vs.length<2?"open":""}><summary>${vs.length<2?"Este aparelho só mostra uma voz em português":"Quer outras vozes?"}</summary>${VOZDICA}</details></div>`:"")+`<div class="fpl" role="group" aria-label="Leitura em voz alta"><button data-ov="volta" aria-label="Trecho anterior">${fou("volta")}</button><button class="p" data-ov="play" aria-label="${ov.on?"Pausar":"Continuar"}">${fou(ov.on?"pausa":"play")}</button><button data-ov="vai" aria-label="Próximo trecho">${fou("vai")}</button><span>${rot}</span><button class="v" data-ov="aj" aria-expanded="${!!ov.aj}" aria-label="Voz e velocidade, agora ${v}"><b>${v}</b><small>voz</small></button><button data-ov="x" aria-label="Fechar a leitura">${fou("x")}</button></div>`;
  if(f)ovEl.querySelector(`[data-ov="${f}"]`)?.focus({preventScroll:true});
}
ovEl.addEventListener("click",e=>{
  const o=e.target.closest("[data-ov]")?.dataset.ov;if(!o||!ov)return;
  if(o==="play")ouvePausa();else if(o==="volta")ouvePula(-1);else if(o==="vai")ouvePula(1);else if(o==="x")ouveFim();
  else if(o==="aj"){ov.aj=!ov.aj;ouvePinta()}
  else if(/^v[lz]/.test(o)){const n=+o.slice(2);if(o[1]==="l"){guarda("central-estudos:voz-vel",String(n));vozTeto=9}else{const x=vozes().l[n];if(!x)return;guarda("central-estudos:voz",vozId(x));vozRuim.delete(vozId(x))}ov.vez++;cala();ouveVai()} /* troca e já continua lendo, para ouvir a diferença */
  else if(o==="denovo"){vozRuim.clear();cala();ouveVai()}
});
addEventListener("pagehide",()=>ouveFim());
/* ---------- grifar e anotar na ficha ----------
   Segurar o dedo num trecho abre a barrinha (Grifar, Anotar). Cada grifo é um item de D.grifos, neste aparelho e dentro do backup: {id: <CÓDIGO>-<letras>, c: ficha, p: [{s: seção, b: quantos blocos depois do título dela, o: posição no texto do bloco, t: trecho}], n: anotação, em}. Trecho que passa de um bloco para outro vira mais de um p.
   Nada vai para o arquivo da ficha: o grifo é pintado por cima, na tela, com <mark class="gr">. Se a ficha mudar, o trecho é procurado pelo texto; sem achar, ele continua na lista "Meus grifos". */
const GMAX=1500,GIC={lapis:'<path d="M4 20l1-4L16 5l3 3L8 19zM13 8l3 3"/>',nota:'<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8 9h8M8 13h4"/>'},gic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${GIC[k]}</svg>`;
const gEl=document.getElementById("grifa"),folha=document.getElementById("folha");let gSel=null,gT=null;
const gDe=c=>D.grifos.filter(g=>g.c===c&&lista(g.p).length).sort((a,b)=>(a.em||"")<(b.em||"")?-1:1),gTxt=g=>lista(g.p).map(x=>x.t).join(" [...] ");
const gFora=b=>b.matches(".fcapa,.fleg,[data-fora]");
/* blocos com a seção e a posição, na mesma conta de leituras */
function gBlocos(){let s="",n=0;return fichaBlocos().map(e=>{if(e.dataset.fs){s=e.dataset.fs;n=0}else n++;return{e,s,b:n}}).filter(x=>!gFora(x.e))}
const gNos=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),l=[];for(let n;n=w.nextNode();)l.push(n);return l};
function gPos(e,no,off){const r=document.createRange();r.selectNodeContents(e);r.setEnd(no,off);return r.toString().length}
/* transforma a seleção em trechos por bloco, sem espaço sobrando nas pontas */
function gLe(r){
  const p=[];for(const x of gBlocos()){
    if(!r.intersectsNode(x.e))continue;const tx=x.e.textContent;let a=x.e.contains(r.startContainer)?gPos(x.e,r.startContainer,r.startOffset):0,z=x.e.contains(r.endContainer)?gPos(x.e,r.endContainer,r.endOffset):tx.length;
    while(a<z&&/\s/.test(tx[a]))a++;while(z>a&&/\s/.test(tx[z-1]))z--;if(z-a>1)p.push({s:x.s,b:x.b,o:a,t:tx.slice(a,z)})}
  return p;
}
function gAcha(bl,x){
  const ok=y=>y&&y.e.textContent.substr(x.o,x.t.length)===x.t,y=bl.find(y=>y.s===x.s&&y.b===x.b);if(ok(y))return{e:y.e,o:x.o};
  for(const l of[bl.filter(y=>y.s===x.s),bl]){let m=null;for(const y of l)for(let i=-1;(i=y.e.textContent.indexOf(x.t,i+1))>=0;){const d=Math.abs(y.b-x.b)*1e4+Math.abs(i-x.o);if(!m||d<m.d)m={e:y.e,o:i,d}}if(m)return m}
  return null;
}
function gPinta(){
  const a=app.querySelector("[data-ficha]");if(!a||!lendo())return;const c=a.dataset.ficha,l=gDe(c),sig=JSON.stringify(l.map(g=>[g.id,g.p,!!g.n]));
  if(a.dataset.g!==sig){
    if(getSelection()?.rangeCount&&!getSelection().isCollapsed&&a.contains(getSelection().anchorNode)&&!gEl.hidden)return void setTimeout(gPinta,900); /* não mexe no texto enquanto ele escolhe o trecho */
    a.dataset.g=sig;for(const m of a.querySelectorAll("mark.gr")){const p=m.parentNode;m.replaceWith(...m.childNodes);p.normalize()}
    const bl=gBlocos();for(const g of l){let i=0;for(const x of g.p){const y=gAcha(bl,x);if(!y)continue;let n=0,z=y.o+x.t.length,ult=null;for(const t of gNos(y.e)){const f=n+t.length,s0=Math.max(y.o,n),s1=Math.min(z,f);if(s1>s0&&(s1-s0>1||t.data.slice(s0-n,s1-n).trim())){let m=t;if(s0>n)m=m.splitText(s0-n);if(s1<f)m.splitText(s1-s0);const k=document.createElement("mark");k.className="gr"+(g.n?" nt":"");k.dataset.gr=g.id;if(!i++){k.tabIndex=0;k.setAttribute("role","button");k.setAttribute("aria-label",(g.n?"Trecho com anotação: ":"Trecho grifado: ")+m.data)}m.replaceWith(k);k.append(m);ult=k}n=f}if(ult&&g.n&&x===g.p.at(-1))ult.classList.add("fimn")}}
  }
  const n=l.length;for(const b of app.querySelectorAll("[data-gl]")){b.hidden=!n;b.querySelector("i").textContent=n}
  const d=document.getElementById("gdica");if(d)d.hidden=D.grifos.length>0;
}
function gBarra(ab){if(gEl.hidden===!ab)return;gEl.hidden=!ab;gEl.innerHTML=ab?`<div role="group" aria-label="Trecho escolhido"><button data-g="grifar">${gic("lapis")}Grifar</button><button data-g="anotar">${gic("nota")}Anotar</button></div>`:""}
document.addEventListener("selectionchange",()=>{
  clearTimeout(gT);if(!lendo())return void(gEl.hidden||gBarra(false));
  gT=setTimeout(()=>{const s=getSelection(),a=app.querySelector("[data-ficha]");let p=[];if(a&&s?.rangeCount&&!s.isCollapsed&&s.toString().trim().length>1){const r=s.getRangeAt(0);if(r.intersectsNode(a))p=gLe(r)}if(p.length){gSel=p;gBarra(true)}else gBarra(false)},320);
});
gEl.addEventListener("pointerdown",e=>e.preventDefault());gEl.addEventListener("mousedown",e=>e.preventDefault());
gEl.addEventListener("click",e=>{const o=e.target.closest("[data-g]")?.dataset.g,p=gSel;if(!o||!p)return;gBarra(false);clearTimeout(gT);getSelection()?.removeAllRanges();gSalva(p,o==="anotar")});
/* junta com grifos que encostam no mesmo bloco, para não pintar um por cima do outro */
function gSalva(p,anota){
  const c=fichaSel;
  if(p.reduce((n,x)=>n+x.t.length,0)>GMAX)return aviso("Trecho grande demais. Escolha um pedaço menor.");
  const tira=[];let n="";if(p.length===1){const x=p[0],e=gBlocos().find(y=>y.s===x.s&&y.b===x.b)?.e.textContent||"";for(let mudou=true;mudou;){mudou=false;for(const g of gDe(c)){const y=g.p[0];if(tira.includes(g)||g.p.length>1||y.s!==x.s||y.b!==x.b||e.substr(y.o,y.t.length)!==y.t||y.o>x.o+x.t.length||y.o+y.t.length<x.o)continue;const a=Math.min(x.o,y.o),z=Math.max(x.o+x.t.length,y.o+y.t.length);x.o=a;x.t=e.slice(a,z);if(g.n)n=n?n+"\n"+g.n:g.n;tira.push(g);mudou=true}}}
  const id=c+"-"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),doc={c,p,n,em:new Date().toISOString()};
  const ok=gTroca(D.grifos.filter(g=>!tira.includes(g)).concat({id,...doc}));if(anota)gAbre(id,true);else if(ok)aviso("Trecho grifado.",()=>gApaga(id,tira));
}
function gApaga(id,volta=[]){return gTroca(D.grifos.filter(g=>g.id!==id).concat(volta.filter(v=>!D.grifos.some(g=>g.id===v.id))))}
/* sem espaço no aparelho, salva() avisa e o grifo fica só até fechar a página */
function gTroca(l){D.grifos=l;const ok=salva();gPinta();return ok}
function gAbre(id,foco){
  const g=D.grifos.find(x=>x.id===id);if(!g)return;const t=gTxt(g);
  folha.innerHTML=`<div class="fi gfi"><h2 id="ftit" tabindex="-1">${g.n?"Sua anotação":foco?"Anotar":"Trecho grifado"}</h2><blockquote>${esc(t.length>320?t.slice(0,320)+"…":t)}</blockquote><label for="gnota">Anotação</label><textarea id="gnota" rows="4" maxlength="1000" placeholder="Escreva com suas palavras">${esc(g.n||"")}</textarea><div class="row"><button class="btn main" data-gs="${esc(id)}">Salvar</button><button class="btn" data-gx="${esc(id)}">Tirar grifo</button><button class="btn" id="ffecha">Fechar</button></div></div>`;
  if(!folha.open)folha.showModal();(foco?document.getElementById("gnota"):document.getElementById("ftit")).focus();
}
function gLista(){
  const l=gDe(fichaSel),d=fichaD[fichaSel],ord=new Map((d?.secoes||[]).map((x,i)=>[x[0],[i,x[1]?x[1].split("-")[1]:""]])),k=g=>(ord.get(g.p[0].s)?.[0]??-1)*1e9+g.p[0].b*1e5+g.p[0].o;l.sort((a,b)=>k(a)-k(b));
  folha.innerHTML=`<div class="fi gfi"><h2 id="ftit" tabindex="-1">Meus grifos <span class="nc">${esc(fichaSel)}, ${l.length} trecho${l.length===1?"":"s"}</span></h2>${l.length?`<ul>${l.map(g=>`<li><button data-gv="${esc(g.id)}"><small>${esc(ord.get(g.p[0].s)?.[1]||"Início")}</small><span>${esc(gTxt(g).slice(0,260))}</span>${g.n?`<em>${gic("nota")}${esc(g.n)}</em>`:""}</button></li>`).join("")}</ul>`:`<p class="muted">Nenhum trecho grifado nesta ficha.</p>`}<div class="row"><button class="btn" id="ffecha">Fechar</button></div></div>`;
  if(!folha.open)folha.showModal();document.getElementById("ftit").focus({preventScroll:true});
}
folha.addEventListener("click",ev=>{
  const b=ev.target.closest("button");if(!b)return void(ev.target===folha&&!document.getElementById("gnota")&&folha.close());
  if(b.id==="ffecha")folha.close();
  else if(b.dataset.gs){const g=D.grifos.find(x=>x.id===b.dataset.gs),n=document.getElementById("gnota").value.trim();if(!g)return folha.close();const ok=gTroca(D.grifos.map(x=>x===g?{...g,n}:x));folha.close();if(ok)aviso(n?"Anotação salva.":"Trecho grifado.")}
  else if(b.dataset.gx){const g=D.grifos.find(x=>x.id===b.dataset.gx);folha.close();if(g&&gApaga(g.id))aviso("Grifo retirado.",()=>gTroca(D.grifos.filter(x=>x.id!==g.id).concat(g)))}
  else if(b.dataset.gv){const id=b.dataset.gv,m=app.querySelector(`mark[data-gr="${id}"]`);if(!m)return gAbre(id);folha.close();fPara=performance.now()+700;fichaTopo(true);m.scrollIntoView({block:"center"});m.focus({preventScroll:true});m.classList.add("pisca");setTimeout(()=>m.classList.remove("pisca"),1600)}
});
folha.addEventListener("close",()=>{folha.innerHTML=""});

/* ---------- aba Conquistas (igual à Central, 30/12) ----------
   Dados neste aparelho, em D.conquistas (lista; vai no backup): {id, em} para medalha e título; {id: "nivel-<matéria>", n, em: {<nível>: ISO}} para nível. Uma vez ganha, não se perde.
   Teimoso Supremo: Lenda em todas as matérias da próxima prova do cronograma da pessoa (proxG). Teimoso Soberano: Lenda em todas as matérias com ficha. */
const nomeErro=nomeF,diaLocal=v=>iso(new Date(v));
/* ---------- níveis por matéria e conquistas (aba Conquistas) ----------
   conquistas/<id>: em (ISO de quando saiu). Níveis: conquistas/nivel-<matéria>: n (2 a 5) e em {<nível>: ISO}. Uma vez ganha, não se perde; nada daqui mexe em outras coleções.
   Pontos da matéria (pontosDe): 1 por acerto em qualquer quiz, sem contar chute, e o extra dos alvos da missão (acertos até a meta vezes v - 1). Abrir o app não dá ponto.
   Níveis (NIV): pontos para chegar; para Lenda, também 80% de acerto nas últimas 20 respostas ou mais da matéria. Teimoso Supremo: Lenda em todas as matérias da próxima prova. Teimoso Soberano (roxo, acima dele): Lenda em todas as matérias com ficha (NC, MG e FT).
   Medalha nova: uma linha em MED: id, ícone (MIC), nome, o que fazer, meta e a conta. sec: true = aparece como ??? até sair. */
const NIV=[null,{n:"Aprendiz",p:0,f:"Todo mestre já foi filhote."},{n:"Prodígio",p:30,f:"Ganhou a faixa e a confiança."},{n:"Especialista",p:70,f:"Corpo firme e olhar de quem estudou."},{n:"Mestre",p:120,f:"Quimono, barba e calma de sobra."},{n:"Lenda",p:180,f:"Força máxima. A banca que lute."}];
function pontosDe(){
  const m={},c=k=>m[k]=m[k]||{p:0,ult:[]};
  const ts=D.tentativas.filter(t=>t.total).sort((a,b)=>(a.quando||a.data)<(b.quando||b.data)?1:-1);
  for(const t of ts){
    const f=t.acertos?Math.max(0,1-(t.acertosNoChute||0)/t.acertos):0,l={};
    for(const[s,v]of t.secoes&&Object.keys(t.secoes).length?Object.entries(t.secoes):[[t.quiz,{a:t.acertos||0,t:t.total}]]){const k=base(s);if(!/^[A-Z]+\d+$/.test(k))continue;l[k]=l[k]||{a:0,t:0};l[k].a+=(v.a||0)*f;l[k].t+=v.t||0}
    for(const[k,v]of Object.entries(l)){c(k).p+=v.a;c(k).ult.push(v)}
  }
  for(const x of D.missoes)for(const a of missaoAnda(x))if(a.t==="secao")c(base(a.s)).p+=a.n*(a.v-1);
  for(const x of lista(D.missaoDia))if(x.ganho)c(x.c).p+=MDP;
  for(const x of Object.values(m)){let a=0,t=0;for(const v of x.ult){if(t>=20)break;a+=v.a;t+=v.t}x.pc=t>=20?Math.round(a/t*100):null;x.p=Math.round(x.p)}
  return m;
}
const nivelCru=x=>{let n=1;for(let i=2;i<NIV.length;i++)if(x&&x.p>=NIV[i].p&&(i<5||x.pc>=80))n=i;return n};
const guardada=id=>D.conquistas.find(x=>x.id===id);
const nivelDe=(c,pts)=>Math.max(nivelCru(pts[c]),guardada("nivel-"+c)?.n||1);
/* matérias da próxima prova, na ordem do concurso */
function matsProva(){
  const g=proxG();
  return g?{g,l:fichasDe(g).map(f=>mid(f.m)).filter(id=>LISTA.some(q=>base(q.id)===id))}:{g:null,l:[]};
}
const diasFechados=()=>D.crono?Object.values(D.crono.dias).filter(d=>{if(!d||!d.data)return false;const p=partesDe(d),f=D.crono.feitos[d.data]||{};return p.length&&p.every(k=>f[k])}).length:0;
function maiorSeq(){const l=diasEstudo();let m=l.length?1:0,n=m;for(let i=1;i<l.length;i++){n=paradoDias(l[i-1],l[i])<=1?n+1:1;m=Math.max(m,n)}return m}
const lotes=f=>new Set(D.tentativas.filter(f).map(t=>t.lote||t.id)).size,horaDe=t=>t.quando?new Date(t.quando).getHours():12;
const MIC={remo:'<path d="M4 20L15 9"/><path d="M14 10c-1-3 2-7 7-7 0 5-4 8-7 7z"/><path d="M3 15c2 0 2 2 4 2"/>',onda:'<path d="M2 8c3-3 5-3 7 0s4 3 6 0 4-3 7 0"/><path d="M2 14c3-3 5-3 7 0s4 3 6 0 4-3 7 0"/><path d="M2 20c3-3 5-3 7 0s4 3 6 0 4-3 7 0"/>',monte:'<path d="M3 20L10 6l4 7 2-3 5 10z"/>',fogo:'<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-8z"/>',alvo:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',estrela:'<path d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/>',visto:'<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5.500-6.500"/>',volta:'<path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/>',mapa:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',raio:'<path d="M13.500 2L4 13.500h6.500L9 22l10-12.500h-6.500z"/>',escudo:'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',livro:'<path d="M12 6c-2-1.500-5-2-9-1.500V18c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V4.500C17 4 14 4.500 12 6z"/><path d="M12 6v13.500"/>',coroa:'<path d="M3 18V7l5 4 4-7 4 7 5-4v11z"/>',sol:'<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M4.500 9l2 2M19.500 9l-2 2"/>',vira:'<path d="M4 17l6-7 4 4 6-8"/><path d="M15 6h5v5"/>'};
const MED=[
  {id:"primeira-remada",i:"remo",t:"Primeira remada",d:"Feche 1 dia do cronograma",m:1,v:diasFechados},
  {id:"mare-cheia",i:"onda",t:"Maré cheia",d:"Feche 7 dias do cronograma",m:7,v:diasFechados},
  {id:"rio-acima",i:"monte",t:"Rio acima",d:"Feche 25 dias do cronograma",m:25,v:diasFechados},
  {id:"embalo",i:"fogo",t:"No embalo",d:"Estude 5 dias seguidos (folga não quebra)",m:5,v:maiorSeq},
  {id:"cem-certeiras",i:"alvo",t:"Cem certeiras",d:"Acerte 100 questões, sem contar chute",m:100,v:p=>p.tot},
  {id:"mil-certeiras",i:"estrela",t:"Mil certeiras",d:"Acerte 1.000 questões, sem contar chute",m:1000,v:p=>p.tot},
  {id:"gabaritou",i:"visto",t:"Gabaritou",d:"Acerte tudo num quiz de 10 ou mais, sem chute",m:1,v:()=>D.tentativas.filter(t=>t.total>=10&&t.acertos===t.total&&!t.acertosNoChute).length},
  {id:"revanche",i:"volta",t:"Revanche",d:"Vença 30 erros nas três revisões",m:30,v:()=>D.erros.filter(e=>e.tipo!=="acerto no chute"&&revDe(e).etapa>=3).length},
  {id:"missao-cumprida",i:"mapa",t:"Missão cumprida",d:"Complete 3 missões da semana",m:3,v:()=>D.missoes.filter(x=>x.ganhos?.tudo).length},
  {id:"tempestade",i:"raio",t:"Tempestade",d:"Faça 5 treinos relâmpago",m:5,v:()=>lotes(t=>t.relampago)},
  {id:"casca-grossa",i:"escudo",t:"Casca grossa",d:"Faça 5 treinos (simulados)",m:5,v:()=>lotes(t=>t.simulado||t.quiz==="PROVA25-Q")},
  {id:"estante-cheia",i:"livro",t:"Estante cheia",d:"Leia 5 fichas até o fim",m:5,v:()=>Object.values(D.leituras).filter(l=>l&&l.fim).length},
  {id:"primeira-lenda",i:"coroa",t:"Primeira lenda",d:"Chegue a Lenda em uma matéria",m:1,v:p=>p.lendas},
  {id:"respawn",i:"volta",t:"Respawn",d:"Voltou a estudar depois de uma parada",m:1,sec:true,v:()=>{const l=diasEstudo();return l.some((d,i)=>i&&paradoDias(l[i-1],d)>=VOLTA)?1:0}},
  {id:"antes-do-sol",i:"sol",t:"Antes do sol",d:"Terminou um quiz antes das 6 da manhã",m:1,sec:true,v:()=>D.tentativas.some(t=>{const h=horaDe(t);return h>=3&&h<6})?1:0},
  {id:"virada",i:"vira",t:"Virada de jogo",d:"Foi de menos de 60% a 90% na mesma matéria",m:1,sec:true,v:()=>D.estudos.some(e=>{const l=lista(e.feitas).filter(f=>f.p!=null);return l.some((f,i)=>f.p<60&&l.slice(i+1).some(g=>g.p>=90))})?1:0}
];
/* ---------- texugo de corpo inteiro: a evolução ----------
   evo(n): níveis 1 a 5, do filhote magrinho à Lenda. O que ele ganha num nível fica nos seguintes: chapéu (depois vai nas costas), faixa (que vira dourada), óculos, barba e quimono, capa.
   Tudo em formas simples, sem imagem e sem ids, para repetir na página sem conflito. evo(n,true) = só cabeça e ombros. evIm(n,busto) = o mesmo desenho parado, como fundo de um quadrado, para não repetir o SVG inteiro em cada linha. */
const EVK={b:"#26242E",o:"#0F0E14",m:"#3D3A48",l:"#5A5668",p:"#C7D0DB",ps:"#98A5B5",g:"#F1E6D2"};
const evN=x=>Math.round(x*10)/10;
/* membro que afina: de um círculo a outro */
function evC(x1,y1,r1,x2,y2,r2){
  const d=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1),b=Math.acos(Math.max(-1,Math.min(1,(r1-r2)/d))),q=(x,y,r,t)=>evN(x+r*Math.cos(t))+" "+evN(y+r*Math.sin(t)),L=b>Math.PI/2?1:0;
  return`M${q(x1,y1,r1,a+b)}L${q(x2,y2,r2,a+b)}A${r2} ${r2} 0 ${L} 0 ${q(x2,y2,r2,a-b)}L${q(x1,y1,r1,a-b)}A${r1} ${r1} 0 ${1-L} 0 ${q(x1,y1,r1,a+b)}z`;
}
const evP=(d,f,s=2.5,c=EVK.o)=>`<path d="${d}" fill="${f}"${s?` stroke="${c}" stroke-width="${s}" stroke-linejoin="round"`:""}/>`;
const evL=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* braço ou perna: pontos [x,y,r]; k = músculo (0 a 1), com luz do lado de cima à esquerda */
function evM(a,b,c,k=0,f=EVK.b){
  if(!k){const u=evC(...b,...c),v=evC(...a,...b);return evP(u,f,5)+evP(v,f,5)+evP(u,f,0)+evP(v,f,0)}
  const pt=(u,v,t)=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t],m=pt(a,b,.45),n=pt(b,c,.35);let s=evP(evC(...b,...c),f)+(k?`<ellipse cx="${evN(n[0])}" cy="${evN(n[1])}" rx="${evN(b[2]*(1+.22*k))}" ry="${evN(b[2]*(1+.5*k))}" transform="rotate(${evN(Math.atan2(c[1]-b[1],c[0]-b[0])*57.3-90)} ${evN(n[0])} ${evN(n[1])})" fill="${f}" stroke="${EVK.o}" stroke-width="2.5"/>`+evP(evC(b[0],b[1],b[2]-1.2,c[0],c[1],c[2]-1.2),f,0):"");
  s+=evP(evC(...a,...b),f)+(k?`<ellipse cx="${evN(m[0])}" cy="${evN(m[1])}" rx="${evN(a[2]*(1+.16*k))}" ry="${evN(a[2]*(1.05+.4*k))}" transform="rotate(${evN(Math.atan2(b[1]-a[1],b[0]-a[0])*57.3-90)} ${evN(m[0])} ${evN(m[1])})" fill="${f}" stroke="${EVK.o}" stroke-width="2.5"/>`+evP(evC(a[0],a[1],a[2]-1.2,b[0],b[1],b[2]-1.2),f,0):"");
  if(k){const h=(u,v,r)=>{const q=Math.atan2(v[1]-u[1],v[0]-u[0]),z=Math.cos(q)>0||Math.abs(Math.cos(q))<.2&&u[0]<150?-1:1,w=pt(u,v,.22),y=pt(u,v,.66),ox=-Math.sin(q)*r*.5*z*(Math.sin(q)>0?-1:1),oy=Math.cos(q)*r*.5*z*(Math.sin(q)>0?-1:1);return evL(`M${evN(w[0]+ox)} ${evN(w[1]+oy)}L${evN(y[0]+ox)} ${evN(y[1]+oy)}`,EVK.l,evN(r*.32))};s+=h(a,b,a[2])+h(b,c,b[2])}
  return s;
}
/* mão fechada com garras; pé */
const evF=(x,y,r,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${evN(r/10)/1})"><path d="M-10-4c0-6 4-8 10-8s10 2 10 8v6c0 6-4 9-10 9s-10-3-10-9z" fill="${EVK.m}" stroke="${EVK.o}" stroke-width="2"/><path d="M-5 1v6M0 1v7M5 1v6" stroke="${EVK.o}" stroke-width="1.6" stroke-linecap="round"/><path d="M-7.500 8v4M-2.500 9.500v4M2.500 9.500v4M7.500 8v4" stroke="${EVK.g}" stroke-width="2.200" stroke-linecap="round"/></g>`;
const evFoot=(x,y,r,d)=>`<g transform="translate(${x} ${y}) scale(${d*r/10} ${r/10})"><path d="M-7-9c5-3 12-1 16 4 4 4 3 9-2 9H-8c-4 0-5-9 1-13z" fill="${EVK.m}" stroke="${EVK.o}" stroke-width="2"/><path d="M-1 0v5M4 0v5M9 1v4" stroke="${EVK.g}" stroke-width="2.200" stroke-linecap="round"/></g>`;
function evT(sy,sh,wy,w,hy,h,nk,f=EVK.b){const c=150;return evP(`M${c-nk} ${sy-16}C${c-sh*.55} ${sy-14} ${c-sh} ${sy-12} ${c-sh} ${sy+8}C${c-sh} ${sy+30} ${c-w-5} ${wy-22} ${c-w} ${wy}C${c-w-1} ${wy+8} ${c-h} ${hy-10} ${c-h} ${hy}Q${c} ${hy+h*.5} ${c+h} ${hy}C${c+h} ${hy-10} ${c+w+1} ${wy+8} ${c+w} ${wy}C${c+w+5} ${wy-22} ${c+sh} ${sy+30} ${c+sh} ${sy+8}C${c+sh} ${sy-12} ${c+sh*.55} ${sy-14} ${c+nk} ${sy-16}z`,f)}
/* peito e abdômen */
function evPeito(sy,sh,wy,w,n){
  const c=150,q=(s)=>`M${c+s*2} ${sy+7}C${c+s*sh*.35} ${sy} ${c+s*sh*.74} ${sy+3} ${c+s*sh*.78} ${sy+19}C${c+s*sh*.74} ${sy+38} ${c+s*sh*.28} ${sy+43} ${c+s*2} ${sy+36}z`;
  let s=evP(q(-1),EVK.m,2)+evP(q(1),EVK.m,2)+evL(`M${c-sh*.62} ${sy+13}C${c-sh*.5} ${sy+7} ${c-sh*.3} ${sy+7} ${c-sh*.18} ${sy+10}M${c+sh*.22} ${sy+10}C${c+sh*.32} ${sy+7} ${c+sh*.5} ${sy+7} ${c+sh*.6} ${sy+12}`,EVK.l,3.5);
  const y0=sy+47,h=(wy+14-y0)/n;for(let i=0;i<n;i++)for(const d of[-1,1])s+=`<rect x="${evN(d<0?c-w*.52:c+1.5)}" y="${evN(y0+i*h)}" width="${evN(w*.52-1.5)}" height="${evN(h-2.5)}" rx="4.500" fill="${EVK.m}"/>`;
  return s;
}
/* ombro com o manto prateado */
const evO=(x,y,rx,ry,a)=>`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="${rx}" ry="${ry}" fill="${EVK.p}" stroke="${EVK.o}" stroke-width="2.500"/><path d="M${-rx*.9} ${ry*.3}A${rx} ${ry} 0 0 0 ${rx*.9} ${ry*.3}Q0 ${ry*.55} ${-rx*.9} ${ry*.3}z" fill="${EVK.ps}"/><path d="M${-rx*.55} ${-ry*.45}Q0 ${-ry*.95} ${rx*.5} ${-ry*.5}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
/* chapéu visto por trás do ombro */
const evHat=(x,y,s,a)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><ellipse rx="60" ry="54" fill="#E2A336" stroke="${EVK.o}" stroke-width="2.600"/><ellipse rx="49" ry="44" fill="#F6BE4B"/><ellipse rx="33" ry="29" fill="none" stroke="#D9482B" stroke-width="8"/><path d="M-60-4l22 2M-42-38l16 14M0-54v20M42-38L26-24M60-4l-22 2" stroke="#C98A2A" stroke-width="2.500" stroke-linecap="round"/></g>`;
/* cabeça: mesma do texugo de frente (TXP), com as peças do nível */
function evH(x,y,s,r,cara,usa){
  const t=k=>usa.includes(k),olho=cara==="kid"?TXC.saudade.replace(TXP.riso,TXP.boca):cara==="ousado"?TXP.olhos+'<path d="M58 80l30 7M142 84l-30 5" stroke="#1B1A20" stroke-width="9" stroke-linecap="round"/><path d="M84 128c10 7 24 6 34-4" fill="none" stroke="#F1E6D2" stroke-width="4" stroke-linecap="round"/>':cara==="calmo"?TXC.firme:TXP.olhos+'<path d="M54 80l36 11M146 80l-36 11" stroke="#1B1A20" stroke-width="10" stroke-linecap="round"/>'+TXP.riso;
  return`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s}) translate(-100 -98)">${TXP.cabeca}${t("barba")?EVBARBA+'<ellipse cx="100" cy="122" rx="30" ry="20" fill="#4A4655"/>':""}${olho}${TXP.nariz}${cara==="kid"?TXP.cora:""}${t("oculos")?EVOC:""}${t("ouro")?EVFX("#FFC94D","#E79A32","#FFE9A8"):t("faixa")?EVFX("#D9482B","#A8321A","#F0765A"):""}${t("chapeu")?`<g transform="translate(100 62) scale(1.26) translate(-100 -60)">${TXP.chapeu}</g>`:""}</g>`;
}
const EVFX=(a,b,c)=>`<g class="fxv"><path d="M154 76c20-14 40-8 58-20-4 20-24 30-52 30z" fill="${b}"/><path d="M156 80c20 0 34 10 50 6-8 16-32 18-50 4z" fill="${a}"/></g><path d="M41 82C58 60 142 60 159 82L157 94C140 75 60 75 43 94z" fill="${a}"/><path d="M52 76C72 64 118 63 138 71" fill="none" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><circle cx="155" cy="79" r="8.500" fill="${a}"/>`;
const EVOC='<g fill="none" stroke="#F2F6FB" stroke-width="5"><circle cx="74" cy="101" r="19.500" fill="#BFE3FF" fill-opacity=".14"/><circle cx="126" cy="101" r="19.500" fill="#BFE3FF" fill-opacity=".14"/><path d="M95 99q5-5 10 0M53 98l-11-5M147 98l11-5" stroke-linecap="round"/></g><path d="M62 96l9-9M114 96l9-9" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>';
const EVBARBA='<path d="M47 112c0 24 7 46 21 64 6 8 14 6 18 14 4 8 8 14 14 22 6-8 10-14 14-22 4-8 12-6 18-14 14-18 21-40 21-64-6 14-14 22-24 26q-29 10-58 0c-10-4-18-12-24-26z" fill="#F2F6FB" stroke="#98A5B5" stroke-width="3" stroke-linejoin="round"/><path d="M66 146c2 16 9 28 20 37M134 146c-2 16-9 28-20 37M100 154v40" fill="none" stroke="#C7D0DB" stroke-width="4" stroke-linecap="round"/>';
const EVCAPA=`<g class="cpv"><path d="M84 146C40 176 30 250 8 330C40 322 52 344 86 338C110 350 140 344 160 350C196 344 214 356 240 342C262 344 274 326 298 330C282 280 270 180 214 146z" fill="#6A2C82" stroke="${EVK.o}" stroke-width="3" stroke-linejoin="round"/><path d="M60 196C48 240 44 290 34 322M250 196C258 240 262 290 272 322M100 230C92 270 92 310 88 334M206 230C212 270 214 310 238 338" fill="none" stroke="#4C1F5E" stroke-width="7" stroke-linecap="round"/><path d="M8 330C40 322 52 344 86 338C110 350 140 344 160 350C196 344 214 356 240 342C262 344 274 326 298 330" fill="none" stroke="#FFC94D" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></g>`;
const EVBR=(l,c="#FFE9A8")=>l.map(([x,y,s])=>`<path class="blv" d="M${x} ${y-s}Q${x+s*.14} ${y-s*.14} ${x+s} ${y}Q${x+s*.14} ${y+s*.14} ${x} ${y+s}Q${x-s*.14} ${y+s*.14} ${x-s} ${y}Q${x-s*.14} ${y-s*.14} ${x} ${y-s}z" fill="${c}"/>`).join("");
/* ---------- skins do texugo (31/12, escolha dele): Pirata de rio, Ninja e Lutador, em todos os níveis ----------
   Só o clima dos animes, desenho nosso. Faixa da cintura: branca, verde, marrom, preta e dourada. Mestre do Lutador = o de antes. Lenda: punho na cintura e o chapéu na outra mão (pose nova, nas três). O Teimoso Supremo é igual nas três.
   A escolha fica neste aparelho (central-skin); sem escolha, Lutador. Peças: r* = roupas; evn1 a evn5 = corpo de cada nível com espaços para a roupa. */
/* ---------- roupas dos três primeiros níveis (propostas) ---------- */
const RC={pano:"#F7F4F9",panoS:"#DCD3E3",calca:"#EDE7F1",calcaL:"#C3B5CC",lil:"#A877BF",lilS:"#86559F",roxo:"#7A3796",roxoE:"#4C1F5E",creme:"#FFE3A3",cremeS:"#D9B864"};
const RF={branca:["#FBFAFC","#CFC6D6"],verde:["#46A85C","#2B7A40"],marrom:["#8E5733","#5E3519"],preta:["#1B1A20","#3D3A48"]};
const rl=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* tubo de pano sobre um membro: partes [[p,q],...], pad = folga */
function rTubo(parts,f,pad=2.5){const ds=parts.map(([p,q])=>evC(p[0],p[1],p[2]+pad,q[0],q[1],q[2]+pad));return ds.map(d=>evP(d,f,5)).join("")+ds.map(d=>evP(d,f,0)).join("")}
/* barra dobrada no fim de uma manga ou perna */
function rBarra(p,q,r,f,w=5){const a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a),ny=Math.cos(a),ux=Math.cos(a),uy=Math.sin(a),x=q[0]-ux*w*.5,y=q[1]-uy*w*.5;
  return evP(`M${evN(x+nx*r)} ${evN(y+ny*r)}L${evN(x-nx*r)} ${evN(y-ny*r)}L${evN(x-nx*r+ux*w)} ${evN(y-ny*r+uy*w)}L${evN(x+nx*r+ux*w)} ${evN(y+ny*r+uy*w)}z`,f,2.2)}
/* faixa na cintura com nó e duas pontas */
function rFaixa(cx,y,w,h,cv,cor,len=22,kx=cx,abre=1){const[a,b]=cor,ky=y+h*.5+cv*.5;
  const ponta=(d,l,g)=>evP(`M${kx+d*2} ${ky+2}L${evN(kx+d*(4+g))} ${evN(ky+l)}L${evN(kx+d*(4+g)+d*7)} ${evN(ky+l+2)}L${kx+d*8} ${ky+1}z`,a,2.2);
  return evP(`M${cx-w} ${y}Q${cx} ${y+cv} ${cx+w} ${y}L${cx+w+.5} ${y+h}Q${cx} ${y+h+cv} ${cx-w-.5} ${y+h}z`,a,2.4)+evL(`M${cx-w+3} ${y+h*.55}Q${cx} ${y+h*.55+cv} ${cx+w-3} ${y+h*.55}`,b,1.6)+ponta(-1,len,4*abre)+ponta(1,len*.85,7*abre)+`<rect x="${kx-6}" y="${evN(ky-h*.6)}" width="12" height="${evN(h*1.25)}" rx="3" fill="${a}" stroke="${EVK.o}" stroke-width="2.200"/>`;
}
const rSvg=f=>`<svg class="txg evo" viewBox="-8 0 316 376" aria-hidden="true">${f}</svg>`;
/* corpo de cima de pano: ombros sy/sh, cintura wy/w, barra yb/wb */
function rTop(sy,sh,wy,w,yb,wb,nk,f,s=2.5){const c=150;return evP(`M${c-nk} ${sy-16}C${c-sh*.55} ${sy-14} ${c-sh} ${sy-12} ${c-sh} ${sy+8}C${c-sh} ${sy+30} ${c-w-5} ${wy-22} ${c-w} ${wy}L${c-wb} ${yb}Q${c} ${yb+6} ${c+wb} ${yb}L${c+w} ${wy}C${c+w+5} ${wy-22} ${c+sh} ${sy+30} ${c+sh} ${sy+8}C${c+sh} ${sy-12} ${c+sh*.55} ${sy-14} ${c+nk} ${sy-16}z`,f,s)}
const rHw=(y,sy,sh,wy,w,yb,wb)=>y<sy+8?sh:y<wy?sh+(w-sh)*(y-sy-8)/(wy-sy-8):w+(wb-w)*(y-wy)/(yb-wy);
function rListras(ys,cor,larg,g){return ys.map(y=>{const h=rHw(y,...g)-1.6;return evL(`M${evN(150-h)} ${y}L${evN(150+h)} ${y}`,cor,larg)}).join("")}
/* bermuda/calça: cintura y0 largura w0; cada perna como tubo até t do membro */
function rCalca(y0,w0,L,R,t,f,pad=3,barra){const pl=[[L[0],L[1]],[L[1],L[2]]],pr=[[R[0],R[1]],[R[1],R[2]]];
  const corta=(m,t)=>t<=1?[[m[0],rl(m[0],m[1],t)]]:[[m[0],m[1]],[m[1],rl(m[1],m[2],t-1)]];
  const tl=corta(L,t),tr=corta(R,t),fimL=tl[tl.length-1],fimR=tr[tr.length-1];
  let s=rTubo(tl,f,pad)+rTubo(tr,f,pad)+evP(`M${150-w0} ${y0}L${150+w0} ${y0}L${150+w0+1} ${y0+10}Q150 ${y0+16} ${150-w0-1} ${y0+10}z`,f,2.4)+evP(`M${150-w0+1.5} ${y0+3}L${150+w0-1.5} ${y0+3}L${150+w0-1} ${y0+9}Q150 ${y0+14} ${150-w0+1} ${y0+9}z`,f,0);
  if(barra)s+=rBarra(fimL[0],fimL[1],fimL[1][2]+pad,barra)+rBarra(fimR[0],fimR[1],fimR[1][2]+pad,barra);
  return s;
}
/* ataduras: riscos em diagonal sobre um trecho de membro */
function rAtad(p,q,n,r,cor="#F2EBDD"){let s=rTubo([[p,q]],cor,r);for(let i=1;i<n;i++){const m=rl(p,q,i/n),a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a),ny=Math.cos(a),R=m[2]+r;s+=evL(`M${evN(m[0]+nx*R-Math.cos(a)*2)} ${evN(m[1]+ny*R-Math.sin(a)*2)}L${evN(m[0]-nx*R+Math.cos(a)*2)} ${evN(m[1]-ny*R+Math.sin(a)*2)}`,"#B9AE9A",1.4)}return s}
/* bermuda curta em forma única (para o filhote): cintura y0/w0, barra yb, centros das pernas xl e xr, meia largura lw */
function rBerm(y0,w0,yb,xl,xr,lw,f,barra){const c=150;let s=evP(`M${c-w0} ${y0}L${c+w0} ${y0}L${xr+lw} ${yb}L${xr-lw} ${yb}L${c} ${yb-7}L${xl+lw} ${yb}L${xl-lw} ${yb}z`,f,2.4);
  if(barra)for(const x of[xl,xr])s+=evP(`M${x-lw-.6} ${yb-4.5}L${x+lw+.6} ${yb-4.5}L${x+lw} ${yb+1}L${x-lw} ${yb+1}z`,barra,2.2);return s}
const L1={L:[[140,336,9],[136,348,8],[135,356,7]],R:[[160,336,9],[164,348,8],[165,356,7]],A:[[134,300,7],[116,318,6],[110,336,5.5]],B:[[166,302,7],[190,292,6],[201,276,5.5]]};
const evn1=(roupa)=>{const{L,R,A,B}=L1,r=roupa;return`${evM(...L)}${evM(...R)}${r.pernas||""}${evFoot(132,361,8,-1)}${evFoot(168,361,8,1)}${evM(...A)}${r.bracoA||""}${evF(109,340,7,8)}${evM(...B)}${r.bracoB||""}${evF(202,271,7,190)}${evT(300,21,326,17,342,19,12)}<ellipse cx="150" cy="326" rx="12" ry="14" fill="${EVK.m}"/>${r.corpo||""}${evH(150,240,.8,-4,"kid",["chapeu"])}`};
const G1=[300,21,326,17,338,20];
const V1={
 pirata:()=>{const{L,R}=L1;return evn1({
  corpo:rBerm(328,18,350,137,163,9,RC.calca,RC.calcaL)+rTop(300,22,326,18,334,19,12,RC.pano)+rListras([306,313,320,327],RC.roxo,3.6,[300,22,326,18,334,19])+rFaixa(150,328,19,5,3,RF.branca,9,161,.3)})},
 ninja:()=>{const{L,R,A,B}=L1;return evn1({
  pernas:rAtad(rl(L[1],L[2],.1),rl(L[1],L[2],.9),3,1.2)+rAtad(rl(R[1],R[2],.1),rl(R[1],R[2],.9),3,1.2),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.55)]],RC.roxo,2.5)+rAtad(rl(A[1],A[2],.15),rl(A[1],A[2],.95),3,1.2),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.55)]],RC.roxo,2.5)+rBarra(B[0],rl(B[0],B[1],.55),9.5,RC.creme,4)+rAtad(rl(B[1],B[2],.15),rl(B[1],B[2],.9),3,1.2),
  corpo:rBerm(328,18,350,137,163,9,RC.calca,RC.calcaL)+rTop(300,22,326,18,334,19,12,RC.roxo)+evL("M136 333Q150 339 164 333",RC.creme,3)+rFaixa(150,327,19,5,3,RF.branca,9,150,.3)})},
 luta:()=>{const{L,R,A,B}=L1;const mA=rl(A[1],A[2],.5),mB=rl(B[1],B[2],.45);return evn1({
  bracoA:rTubo([[A[0],A[1]],[A[1],mA]],RC.pano,3)+rBarra(A[1],mA,mA[2]+3,RC.panoS,5),
  bracoB:rTubo([[B[0],B[1]],[B[1],mB]],RC.pano,3)+rBarra(B[1],mB,mB[2]+3,RC.panoS,5),
  corpo:rBerm(330,19,352,137,163,9.5,RC.pano,RC.panoS)+rTop(300,23,326,20,341,22,12,RC.pano)+`<path d="M142 297L150 316L158 297z" fill="${EVK.b}"/>`+evP("M139 297L152 333L158 333L145 296z",RC.panoS,2)+evP("M161 297L148 333L142 333L155 296z",RC.pano,2)+rFaixa(150,329,21,5,3,RF.branca,11,150,.3)})}
};
const L2={L:[[137,286,15],[127,318,12],[126,350,9.5]],R:[[163,286,15],[173,318,12],[174,350,9.5]],A:[[115,226,11],[86,254,9],[116,274,8]],B:[[185,226,11],[214,254,9],[184,274,8]]};
const evn2=(r)=>{const{L,R,A,B}=L2;return`${evHat(196,212,.62,14)}${r.tras||""}${evM(...L,.35)}${evM(...R,.35)}${r.pernas||""}${evFoot(122,360,11,-1)}${evFoot(178,360,11,1)}${evT(222,38,268,25,292,28,13)}${evPeito(222,38,268,25,2)}${r.corpo||""}${evM(...A,.35)}${evM(...B,.35)}${r.bracos||""}${evF(119,276,9,-60)}${evF(181,276,9,60)}${evO(116,219,13,10,-28)}${evO(184,219,13,10,28)}${evH(150,168,.74,2,"ousado",["faixa"])}`};
const L3={L:[[133,272,21],[120,314,17],[118,348,13]],R:[[167,272,21],[180,314,17],[182,348,13]],A:[[98,198,19],[88,238,15],[164,240,13]],B:[[202,198,19],[212,238,15],[134,222,13]]};
const evn3=(r)=>{const{L,R,A,B}=L3;return`${evHat(212,176,.74,14)}${r.tras||""}${evM(...L,.6)}${evM(...R,.6)}${r.pernas||""}${evFoot(112,359,14,-1)}${evFoot(188,359,14,1)}${evT(188,58,246,34,280,38,17)}${evPeito(188,58,246,34,3)}${r.corpo||""}${evM(...A,.6)}${r.bracoA||""}${evF(172,240,12,-80)}${evM(...B,.6)}${r.bracoB||""}${evF(126,220,12,82)}${evO(98,184,21,15,-24)}${evO(202,184,21,15,24)}${r.frente||""}${evH(150,132,.74,0,"calmo",["faixa","oculos"])}`};
/* braçadeira (protetor de antebraço) e munhequeira */
function rBrac(p,q,f="#6E7484",l="#AEB6C4"){const a=Math.atan2(q[1]-p[1],q[0]-p[0]),nx=-Math.sin(a)*p[2]*.45,ny=Math.cos(a)*p[2]*.45;return rTubo([[p,q]],f,1.6)+evL(`M${evN(p[0]+nx)} ${evN(p[1]+ny)}L${evN(q[0]+nx)} ${evN(q[1]+ny)}`,l,2.2)}
const rMunh=(m,a,f=RC.roxo)=>rTubo([[rl(m,a,0),rl(m,a,.25)]],f,2.2);
/* colete aberto: painel esquerdo e direito (s = escala do tronco) */
function rColete(sy,sh,wy,w,yb,ab,f,borda){let s="";for(const d of[-1,1]){const X=x=>evN(150+d*x);s+=evP(`M${X(ab)} ${sy-15}C${X(sh*.55)} ${sy-14} ${X(sh)} ${sy-12} ${X(sh)} ${sy+8}C${X(sh)} ${sy+30} ${X(w+5)} ${wy-22} ${X(w)} ${wy}L${X(w+2)} ${yb}L${X(ab*.6)} ${yb+4}L${X(ab*.8)} ${sy+30}z`,f,2.5)+evL(`M${X(ab+1.5)} ${sy-12}L${X(ab*.8+1.5)} ${sy+30}L${X(ab*.6+1.5)} ${yb+2}`,borda,3)}return s}
const V2={
 pirata:()=>{const{L,R}=L2;return evn2({
  corpo:rCalca(278,27,L,R,1.05,RC.calca,3,RC.calcaL)+rColete(222,40,268,27,292,13,RC.roxo,RC.creme)+[240,256].map(y=>`<circle cx="${150-12}" cy="${y}" r="2.6" fill="${RC.creme}" stroke="${EVK.o}" stroke-width="1.400"/>`).join("")+rFaixa(150,278,27,7,4,RF.verde,14,164,.4)})},
 ninja:()=>{const{L,R,A,B}=L2;return evn2({
  pernas:rAtad(rl(L[1],L[2],.35),rl(L[1],L[2],.95),4,1.5)+rAtad(rl(R[1],R[2],.35),rl(R[1],R[2],.95),4,1.5),
  corpo:rCalca(278,27,L,R,1.3,RC.calca,3)+rTop(222,39,268,26,292,29,13,RC.roxo)+evP("M128 210L166 290L176 290L140 208z",RC.roxoE,2)+evP("M172 210L146 262L138 258L160 208z",RC.roxoE,2)+rFaixa(150,278,27,7,4,RF.verde,13,150,.4),
  bracos:rBrac(rl(A[1],A[2],.25),rl(A[1],A[2],.85))+rBrac(rl(B[1],B[2],.25),rl(B[1],B[2],.85))})},
 luta:()=>{const{L,R,A,B}=L2;return evn2({
  corpo:rCalca(278,27,L,R,1.55,RC.pano,3.5,RC.panoS)+rTop(222,39,268,26,294,30,13,RC.pano)+`<path d="M136 210L150 246L164 210z" fill="${EVK.b}"/>`+evP("M133 210L156 280L165 280L143 208z",RC.panoS,2)+evP("M167 210L146 280L138 280L157 208z",RC.pano,2)+rFaixa(150,279,28,7,4,RF.verde,16,150,.3),
  bracos:rMunh(A[2],A[1])+rMunh(B[2],B[1])})}
};
const V3={
 pirata:()=>{const{L,R,A,B}=L3;return evn3({
  tras:evP("M94 246C88 280 90 312 96 334L132 330L150 300L168 330L204 334C210 312 212 280 206 246z",RC.roxo,3)+evL("M98 326L130 322M170 322L202 326",RC.creme,5),
  corpo:rCalca(256,36,L,R,1.9,RC.calca,3.5,RC.calcaL)+rTop(188,58,246,35,282,38,17,RC.pano)+`<path d="M134 172L150 214L166 172z" fill="${EVK.b}"/>`+rFaixa(150,258,36,9,5,RF.marrom,18,168,.4)+rColete(188,62,246,38,300,24,RC.roxo,RC.creme)+[226,250,274].map(y=>`<circle cx="${150-30}" cy="${y}" r="3" fill="${RC.creme}" stroke="${EVK.o}" stroke-width="1.500"/>`).join(""),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.85)]],RC.roxo,3.5)+rBarra(A[0],rl(A[0],A[1],.85),20.5,RC.creme,6),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.85)]],RC.roxo,3.5)+rBarra(B[0],rl(B[0],B[1],.85),20.5,RC.creme,6)})},
 ninja:()=>{const{L,R,A,B}=L3;return evn3({
  pernas:rAtad(rl(L[1],L[2],.55),rl(L[1],L[2],.98),3,2)+rAtad(rl(R[1],R[2],.55),rl(R[1],R[2],.98),3,2),
  corpo:rCalca(256,36,L,R,1.55,RC.calca,3.5)+rTop(188,60,246,36,286,40,17,RC.roxo)+evP("M112 168L164 284L178 284L128 166z",RC.roxoE,2.5)+evP("M188 168L146 246L134 240L172 166z",RC.roxoE,2.5)+evP("M106 166C110 150 124 146 150 146C176 146 190 150 194 166L184 176C172 166 128 166 116 176z",RC.roxoE,2.5)+rFaixa(150,258,37,9,5,RF.marrom,16,150,.4),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.6)]],RC.roxo,3)+rBrac(rl(A[1],A[2],.2),rl(A[1],A[2],.75)),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.6)]],RC.roxo,3)+rBrac(rl(B[1],B[2],.2),rl(B[1],B[2],.75))})},
 luta:()=>{const{L,R,A,B}=L3;return evn3({
  corpo:rCalca(256,36,L,R,1.85,RC.calca,4,RC.calcaL)+rTop(188,60,246,36,286,40,17,RC.lil)+`<path d="M130 172L150 222L170 172z" fill="${EVK.b}"/>`+evP("M124 172L156 270L168 270L136 170z",RC.creme,2.2)+evP("M176 172L146 270L134 270L164 170z",RC.creme,2.2)+rFaixa(150,258,37,9,5,RF.marrom,20,150,.3),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.75)]],RC.lil,3.5)+rBarra(A[0],rl(A[0],A[1],.75),20,RC.creme,5)+rMunh(A[2],A[1]),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.75)]],RC.lil,3.5)+rBarra(B[0],rl(B[0],B[1],.75),20,RC.creme,5)+rMunh(B[2],B[1])})}
};
const L4={L:[[122,268,29],[100,314,24],[94,342,19]],R:[[178,268,29],[200,314,24],[206,342,19]],A:[[84,176,25],[62,216,20],[90,250,16]],B:[[216,176,25],[246,206,20],[248,160,16]]};
const PALMA=`<g transform="translate(249 142) rotate(8) scale(1.500)"><path d="M-9-4v-11M-3-6v-13M3-6v-13M9-4v-11" stroke="${EVK.o}" stroke-width="7.500" stroke-linecap="round"/><path d="M-9-4v-11M-3-6v-13M3-6v-13M9-4v-11" stroke="${EVK.m}" stroke-width="5" stroke-linecap="round"/><path d="M-12-4h24v7c0 7-5 10-12 10s-12-3-12-10z" fill="${EVK.m}" stroke="${EVK.o}" stroke-width="1.700"/><path d="M-6 0q6-4 12 0 1 6-6 7-7-1-6-7z" fill="#E7A48C"/></g>`;
const evn4=(r)=>{const{L,R,A,B}=L4;return`${evHat(224,150,.82,14)}${r.tras||""}${evM(...L,0,"#EDE7F1")}${evM(...R,0,"#EDE7F1")}${evL("M112 290L98 326M188 290L202 326","#C3B5CC",4)}${r.pernas||""}${evFoot(86,359,16,-1)}${evFoot(214,359,16,1)}${r.corpo}${evM(...A,.75)}${evF(96,254,15,-50)}${r.bracoA||""}${evM(...B,.75)}${PALMA}${r.bracoB||""}${evH(150,112,.76,0,"calmo",["faixa","oculos","barba"])}`};
const V4={
 luta:()=>`${evHat(224,150,.82,14)}${(()=>{const K="#7A3796",D="#4C1F5E";return`${evM([122,268,29],[100,314,24],[94,342,19],0,"#EDE7F1")}${evM([178,268,29],[200,314,24],[206,342,19],0,"#EDE7F1")}${evL("M112 290L98 326M188 290L202 326","#C3B5CC",4)}${evFoot(86,359,16,-1)}${evFoot(214,359,16,1)}${evT(164,72,232,44,274,50,20,K)}<path d="M120 148L160 240L150 262L104 196z" fill="${D}" opacity=".35"/>${evPeito(166,40,205,26,1)}<path d="M112 150L146 250L160 250L128 148zM188 150L142 262L128 254L172 148z" fill="#FFE3A3" stroke="${EVK.o}" stroke-width="2.500" stroke-linejoin="round"/><path d="M102 252Q150 266 198 252L199 270Q150 284 101 270z" fill="#1B1A20" stroke="${EVK.o}" stroke-width="2.500"/><path d="M146 262l-14 44 13 4 9-40 12 34 12-6-18-38z" fill="#1B1A20" stroke="#3D3A48" stroke-width="2.500" stroke-linejoin="round"/>${evM([84,176,25],[62,216,20],[90,250,16],.75)}${evF(96,254,15,-50)}${evP(evC(84,174,28,66,206,25),K)}${evL("M46 214Q62 232 86 222","#FFE3A3",6)}${evM([216,176,25],[246,206,20],[248,160,16],.75)}<g transform="translate(249 142) rotate(8) scale(1.500)"><path d="M-9-4v-11M-3-6v-13M3-6v-13M9-4v-11" stroke="${EVK.o}" stroke-width="7.500" stroke-linecap="round"/><path d="M-9-4v-11M-3-6v-13M3-6v-13M9-4v-11" stroke="${EVK.m}" stroke-width="5" stroke-linecap="round"/><path d="M-12-4h24v7c0 7-5 10-12 10s-12-3-12-10z" fill="${EVK.m}" stroke="${EVK.o}" stroke-width="1.700"/><path d="M-6 0q6-4 12 0 1 6-6 7-7-1-6-7z" fill="#E7A48C"/></g>${evP(evC(216,174,28,236,196,25),K)}${evL("M222 218Q246 224 258 204","#FFE3A3",6)}`})()}${evH(150,112,.76,0,"calmo",["faixa","oculos","barba"])}`,
 pirata:()=>{const{L,R,A,B}=L4,K=RC.roxo;return evn4({
  tras:evP("M92 230C80 280 78 320 84 346L122 340L150 300L178 340L216 346C222 320 220 280 208 230z",K,3)+evL("M88 338L120 333M180 333L212 338",RC.creme,6),
  corpo:evT(164,70,232,42,274,48,20,RC.pano)+`<path d="M130 148L150 196L170 148z" fill="${EVK.b}"/>`+rFaixa(150,252,48,12,7,RF.preta,26,176,.4)+rColete(164,74,232,46,300,26,K,RC.creme)+[206,234,262].map(y=>`<circle cx="${150-38}" cy="${y}" r="3.400" fill="${RC.creme}" stroke="${EVK.o}" stroke-width="1.500"/>`).join(""),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.95)]],K,4)+rBarra(A[0],rl(A[0],A[1],.95),26,RC.creme,7),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.9)]],K,4)+rBarra(B[0],rl(B[0],B[1],.9),26,RC.creme,7)})},
 ninja:()=>{const{L,R,A,B}=L4,K=RC.roxo;return evn4({
  pernas:rAtad(rl(L[1],L[2],.55),rl(L[1],L[2],1),3,2.5)+rAtad(rl(R[1],R[2],.55),rl(R[1],R[2],1),3,2.5),
  corpo:evT(164,72,232,44,274,50,20,K)+evP("M110 150L168 268L184 266L128 146z",RC.roxoE,2.5)+evP("M190 150L144 240L130 232L172 146z",RC.roxoE,2.5)+evP("M100 150C104 128 122 122 150 122C178 122 196 128 200 150L188 160C174 146 126 146 112 160z",RC.roxoE,2.5)+rFaixa(150,252,48,12,7,RF.preta,22,150,.35),
  bracoA:rTubo([[A[0],rl(A[0],A[1],.75)]],K,4)+rBrac(rl(A[1],A[2],.15),rl(A[1],A[2],.8)),
  bracoB:rTubo([[B[0],rl(B[0],B[1],.75)]],K,4)+rBrac(rl(B[1],B[2],.15),rl(B[1],B[2],.8))})}
};
/* Lenda com pose nova: punho na cintura e o outro braço erguido mostrando o muque */
const L5={L:[[120,262,33],[96,310,27],[88,340,21]],R:[[180,262,33],[204,310,27],[212,340,21]],A:[[70,164,31],[34,214,26],[86,250,20]],B:[[230,164,31],[262,212,26],[244,260,21]]};
const evn5=(r)=>{const{L,R,A,B}=L5;return`<g class="glv">${[150,134,118,102,86,70].map(q=>`<circle cx="150" cy="176" r="${q}" fill="#FFD977" opacity=".1"/>`).join("")}</g>${EVCAPA}${r.tras||""}${evM(...L,0,"#EDE7F1")}${evM(...R,0,"#EDE7F1")}${evL("M110 288L92 326M190 288L208 326","#C3B5CC",4.500)}${r.pernas||""}${evFoot(78,358,18,-1)}${evFoot(222,358,18,1)}${evT(148,92,222,50,268,55,24)}${evPeito(150,92,222,50,3)}${r.corpo||""}${evM(...A,1)}${evF(90,252,19,-60)}${r.bracoA||""}${evM(...B,1)}${r.bracoB||""}${evHat(250,310,.74,-22)}${evF(246,270,20,-4)}${evO(68,146,35,24,-22)}${evO(232,146,35,24,22)}${r.frente||""}${evH(150,92,.78,0,"forte",["ouro","oculos","barba"])}${EVBR([[30,96,13],[292,40,12],[18,214,9],[286,226,10],[60,40,9]])}`};
const LENDA_LUTA=`${[1,-1].map(d=>`<g transform="translate(150 0) scale(${d} 1)"><path d="M34 134C60 134 84 138 92 158C92 186 66 206 56 226L58 254L34 258C44 220 40 170 22 136z" fill="#7A3796" stroke="${EVK.o}" stroke-width="2.800" stroke-linejoin="round"/><path d="M22 136C42 172 46 220 34 258L46 256C58 216 54 168 38 134z" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.200" stroke-linejoin="round"/></g>`).join("")}<path d="M94 246Q150 264 206 246L208 268Q150 286 92 268z" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.800"/><path d="M144 262l-16 50 15 4 10-44 14 38 13-7-20-42z" fill="#E79A32" stroke="${EVK.o}" stroke-width="2.500" stroke-linejoin="round"/>`;
const ALCA=`<path d="M84 132Q150 176 216 132" fill="none" stroke="#FFC94D" stroke-width="7" stroke-linecap="round"/><circle cx="84" cy="133" r="9" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.500"/><circle cx="216" cy="133" r="9" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.500"/>`;
const RFD=["#FFC94D","#E79A32"];
const V5={
 luta:()=>evn5({corpo:LENDA_LUTA,frente:ALCA}),
 pirata:()=>{const{L,R}=L5,K=RC.roxo;return evn5({
  tras:evP("M84 226C70 280 66 324 72 350L118 344L150 300L182 344L228 350C234 324 230 280 216 226z",K,3)+evL("M76 342L116 336M184 336L224 342","#FFC94D",6),
  corpo:rFaixa(150,248,56,14,8,RFD,30,182,.4)+rColete(148,96,222,54,300,30,K,"#FFC94D")+[192,222,252].map(y=>`<circle cx="${150-44}" cy="${y}" r="4" fill="#FFC94D" stroke="${EVK.o}" stroke-width="1.600"/>`).join("")+evP("M96 150C80 126 86 104 100 96L116 120z",K,2.5)+evP("M204 150C220 126 214 104 200 96L184 120z",K,2.5)+evL("M100 98L114 120M200 98L186 120","#FFC94D",3),
  frente:ALCA})},
 ninja:()=>{const{L,R,A,B}=L5,K=RC.roxo;return evn5({
  pernas:rAtad(rl(L[1],L[2],.55),rl(L[1],L[2],1),3,2.5)+rAtad(rl(R[1],R[2],.55),rl(R[1],R[2],1),3,2.5),
  corpo:evT(148,94,222,52,268,57,24,K)+evPeito(150,40,196,24,0)+evP("M100 136L170 262L188 260L120 132z",RC.roxoE,2.5)+evL("M118 134L184 258","#FFC94D",3)+evP("M200 136L146 234L132 226L180 132z",RC.roxoE,2.5)+evL("M182 134L138 226","#FFC94D",3)+`<path d="M94 246Q150 264 206 246L208 268Q150 286 92 268z" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.800"/>`,
  bracoA:rMunh(rl(A[2],A[1],.22),A[1],"#FFC94D"),
  bracoB:rMunh(rl(B[2],B[1],.22),B[1],"#FFC94D")})}
};
const EVS={pirata:[null,V1.pirata,V2.pirata,V3.pirata,V4.pirata,V5.pirata],ninja:[null,V1.ninja,V2.ninja,V3.ninja,V4.ninja,V5.ninja],luta:[null,V1.luta,V2.luta,V3.luta,V4.luta,V5.luta]};
const SKINS=[["pirata","Pirata de rio"],["ninja","Ninja"],["luta","Lutador"]],skinAtual=()=>{const s=le("central-estudos:skin");return EVS[s]?s:"luta"};
const EVB=[null,"76 118 158 158","92 104 116 116","84 66 132 132","78 40 144 144","74 16 152 152"];
/* Teimoso Supremo: o corpo da Lenda, ainda maior, em posição de carregar energia, com a aura, os raios e o rosto que já eram dele */
/* AURA já vem do texugo vivo, mais abaixo no arquivo */
/* 31/12: corpo maior (um pouco mais alto que a Lenda na mesma caixa), aura junto */
const SUPREMO=`<svg class="txg supremo" viewBox="-132 -206 564 596" aria-hidden="true"><g class="aura" transform="translate(-40 -92.500) scale(1.750)"><g class="au a1"><path d="${AURA}" fill="#F0A02C" opacity=".55"/></g><g class="au a2"><path d="${AURA}" fill="#FFC94D" opacity=".75" transform="translate(12 20) scale(.88)"/></g><g class="au a3"><path d="${AURA}" fill="#FFF0B8" opacity=".85" transform="translate(24 40) scale(.76)"/></g></g><g class="pz" transform="translate(-40 -92.500) scale(1.750)">${[[-26,150,5],[8,60,4],[46,20,5],[112,-20,4],[158,24,5],[200,70,4],[226,158,5],[20,214,4],[186,220,4]].map(([x,y,r],i)=>`<ellipse class="p${i%3}" style="--d:${-i*.37}s" cx="${x}" cy="${y}" rx="${r*.55}" ry="${r*1.7}" fill="#FFF6D2"/>`).join("")}</g><g class="sc"><g transform="translate(150 366) scale(1.5) translate(-150 -366)"><g transform="translate(150 366) scale(1.16 1.1) translate(-150 -350)">${EVCAPA}</g>${evM([114,262,38],[82,308,32],[68,340,25],0,"#EDE7F1")}${evM([186,262,38],[218,308,32],[232,340,25],0,"#EDE7F1")}${evL("M100 286L74 326M200 286L226 326","#C3B5CC",5)}${evFoot(56,358,21,-1)}${evFoot(244,358,21,1)}${evT(146,106,222,56,268,62,28)}${evPeito(148,106,222,56,3)}${[1,-1].map(d=>`<g transform="translate(150 0) scale(${d*1.14} 1)"><path d="M34 132C60 132 84 136 92 156C92 186 66 206 56 226L58 254L34 258C44 220 40 170 22 134z" fill="#7A3796" stroke="${EVK.o}" stroke-width="2.800" stroke-linejoin="round"/><path d="M22 134C42 172 46 220 34 258L46 256C58 216 54 168 38 132z" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.200" stroke-linejoin="round"/></g>`).join("")}<path d="M86 246Q150 266 214 246L216 269Q150 289 84 269z" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.800"/><path d="M143 264l-18 56 17 4 10-48 16 42 14-8-22-46z" fill="#E79A32" stroke="${EVK.o}" stroke-width="2.500" stroke-linejoin="round"/>${[1,-1].map(d=>`<g transform="translate(150 0) scale(${d} 1)">${evM([-98,160,39],[-152,206,32],[-108,254,24],1)}<path d="M-134 222L-102 250" stroke="${EVK.o}" stroke-width="0"/>${evF(-98,262,24,-42)}${evO(-100,138,43,30,-22)}<path d="M-138 148Q-100 172-64 142" fill="none" stroke="#FFC94D" stroke-width="5" stroke-linecap="round"/></g>`).join("")}${evHat(256,306,.86,-22)}<g transform="translate(150 0) scale(-1 1)">${evF(-98,262,24,-42)}</g><path d="M76 130Q150 180 224 130" fill="none" stroke="#FFC94D" stroke-width="7.500" stroke-linecap="round"/><circle cx="76" cy="130" r="10" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.500"/><circle cx="224" cy="130" r="10" fill="#FFC94D" stroke="${EVK.o}" stroke-width="2.500"/><g transform="translate(150 78) scale(.97) translate(-100 -98)">${TXP.cabeca}<path d="M50 92C40 60 60 44 100 44s60 16 50 48" fill="none" stroke="#FFE9A8" stroke-width="4" opacity=".9"/><g class="so"><circle cx="74" cy="102" r="19" fill="#FFC94D" opacity=".45"/><circle cx="126" cy="102" r="19" fill="#FFC94D" opacity=".45"/><circle cx="74" cy="102" r="14" fill="#FFD977"/><circle cx="126" cy="102" r="14" fill="#FFD977"/><circle cx="74" cy="102" r="7.500" fill="#FFFBEB"/><circle cx="126" cy="102" r="7.500" fill="#FFFBEB"/></g><path d="M54 82l34 12M146 82l-34 12" stroke="#1B1A20" stroke-width="10" stroke-linecap="round"/><path d="M80 128c10 7 30 7 40 0-2 12-10 16-20 16s-18-4-20-16z" fill="#F6EDDB" stroke="#2B2932" stroke-width="2.500" stroke-linejoin="round"/><path d="M90 131v11M100 132.500v11.500M110 131v11" stroke="#2B2932" stroke-width="2"/>${TXP.nariz}<path d="M156 72c16-16 30-14 42-26-2 18-16 32-40 34z" fill="#E79A32"/><path d="M158 78c14-2 28 4 38 0-8 14-24 16-38 8z" fill="#C97A1C"/><path d="M41 82C58 62 142 62 159 82L157 92C140 74 60 74 43 92z" fill="#FFC94D"/><circle cx="155" cy="78" r="8" fill="#FFC94D"/></g></g></g><g class="rs" transform="translate(-40 -92.500) scale(1.750)" fill="none" stroke-linejoin="round" stroke-linecap="round">${["M-22 40L2 66L-10 72L14 104","M222 34L200 62L212 70L188 100","M-26 190L-4 176L-8 200L16 190","M228 196L206 180L210 206L186 196"].map((d,i)=>`<g class="ry" style="--d:${[0,-.9,-1.7,-2.3][i]}s"><path d="${d}" stroke="#FFC94D" stroke-width="8" opacity=".55"/><path d="${d}" stroke="#FFFBEB" stroke-width="3.500"/></g>`).join("")}</g><g class="pd" transform="translate(-40 -92.500) scale(1.750)">${[[-34,250,7],[-6,266,5],[206,264,6],[238,244,8]].map(([x,y,r],i)=>`<path style="--d:${-i*.6}s" d="M${x-r} ${y}l${r*.5} ${-r*.8} ${r} ${r*.1} ${r*.5} ${r*.8} ${-r*.8} ${r*.6} ${-r} ${-r*.2}z" fill="#8A6A98" stroke="#0F0E14" stroke-width="2" stroke-linejoin="round"/>`).join("")}</g></svg>`;
const evo=(n,busto,cl="",sk=skinAtual())=>`<svg class="txg evo n${n} ${cl}" viewBox="${busto?EVB[n]:"-8 0 316 376"}" aria-hidden="true">${EVS[sk][n]()}</svg>`;
const evCss=new Set();
function evIm(n,busto,sk=skinAtual()){
  if(!evCss.has(sk)){evCss.add(sk);const e=document.createElement("style");e.textContent=[1,2,3,4,5].flatMap(k=>[0,1].map(b=>`.ev${b?"b":"c"}${k}-${sk}{background-image:url("data:image/svg+xml,${encodeURIComponent(evo(k,!!b,"",sk).replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" '))}")}`)).join("");document.head.append(e)}
  return`<i class="evi ${busto?"evb evb":"evc evc"}${n}-${sk}" aria-hidden="true"></i>`;
}
const FRASE="Seu novo hobby é ser aprovado em concursos";

function marajoara(x1,x2,y,h,cor){ // faixa de grafismo: gregas em degrau
  let d="";const p=h*1.6;for(let x=x1;x<x2-p;x+=p)d+=`M${x} ${y+h}v${-h}h${p*.5}v${h*.5}h${-p*.25}`;return`<path d="${d}" fill="none" stroke="${cor}" stroke-width="2" stroke-linejoin="miter"/>`;
}
const D2={o:"#0F0E14",pelo:"#26242E",pelo2:"#3D3A48",acai:"#2E1038",acai2:"#4C215D",acai3:"#6B2A7A",lil:"#AE62E8",lil2:"#DFB3FF",luz:"#F4DEFF",ouro:"#FFC94D",ouro2:"#E79A32",garra:"#F1E6D2",calca:"#E9DDF2",calca2:"#C9B8D8"};
const fN=v=>Math.round(v*10)/10;
function pataAberta(x,y,s,rot,uid){ // palma virada para a frente, quatro dedos e garras longas
  const dedos=[[-13,-15,-22],[-5,-20,-7],[5,-20,7],[13,-15,22]].map(([dx,dy,a])=>`<g transform="translate(${dx} ${dy}) rotate(${a})"><path d="M-4 2V-8a4 4 0 0 1 8 0V2z" fill="${D2.pelo2}" stroke="${D2.o}" stroke-width="1.8"/><path d="M-2.5-11C-2-18 1-22 4-24C3-18 2.500-14 2-11z" fill="${D2.garra}" stroke="${D2.o}" stroke-width="1.2" stroke-linejoin="round"/></g>`).join("");
  return`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M-18-12C-18-2-14 12 0 13C14 12 18-2 18-12C10-16-10-16-18-12z" fill="${D2.pelo2}" stroke="${D2.o}" stroke-width="2.200"/>${dedos}<ellipse cx="0" cy="-1" rx="8" ry="6" fill="#4A4655"/><path d="M-22-6C-30-10-32-16-28-22C-24-16-20-14-16-12" fill="${D2.pelo2}" stroke="${D2.o}" stroke-width="1.8"/></g>`;
}
/* Forma desperta, quinta versão (30/12 16h56): círculos girando no próprio centro (círculo invisível do tamanho do anel), sem estrela:
   símbolo de anéis, raios e grafismo marajoara; ombreiras douradas; olhos de luz roxa forte; pernas e pés no traço do Teimoso Supremo
   (calça clara, faixas no tornozelo, evFoot); capuz mais redondo, com dobras e sombra no rosto. */
function simbolo(r,cor,cor2,n=12){ // anéis + raios + pontos, centrado em 0 0 (sem estrela)
  const f=fN;let raios="",pontos="";for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);raios+=`M${f(c*r*.42)} ${f(s*r*.42)}L${f(c*r*.78)} ${f(s*r*.78)}`;pontos+=`<circle cx="${f(c*r*.88)}" cy="${f(s*r*.88)}" r="${f(r*.035)}" fill="${cor2}"/>`}
  let arcos="";for(let i=0;i<4;i++){const a0=i*Math.PI/2+.25,a1=a0+Math.PI/2-.5,p=(a,rr)=>`${f(Math.cos(a)*rr)} ${f(Math.sin(a)*rr)}`;arcos+=`M${p(a0,r*.62)}A${f(r*.62)} ${f(r*.62)} 0 0 1 ${p(a1,r*.62)}`}
  return`<circle r="${r}" fill="none" stroke="none"/><circle r="${r}" fill="none" stroke="${cor}" stroke-width="${f(r*.025+1)}"/><circle r="${f(r*.94)}" fill="none" stroke="${cor}" stroke-width="1.400"/><circle r="${f(r*.38)}" fill="none" stroke="${cor}" stroke-width="${f(r*.02+1)}"/><path d="${raios}" stroke="${cor}" stroke-width="${f(r*.012+1)}" stroke-linecap="round"/><path d="${arcos}" fill="none" stroke="${cor2}" stroke-width="${f(r*.016+1)}" stroke-linecap="round"/>${pontos}`;
}
function gregaC(r,n,cor){ // grafismo marajoara centrado em 0 0
  const f=fN;let d="";for(let i=0;i<n;i++){const a=i/n*Math.PI*2,p=(rr,da)=>`${f(rr*Math.cos(a+da))} ${f(rr*Math.sin(a+da))}`;d+=`M${p(r-5,0)}L${p(r+5,0)}L${p(r+5,.05)}L${p(r,.05)}L${p(r,.09)}`}
  return`<path d="${d}" fill="none" stroke="${cor}" stroke-width="2"/>`;
}
function runasC(r,n,cor){const f=fN;let s="";for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=f(r*Math.cos(a)),y=f(r*Math.sin(a)),k=i%3,rot=f(a*57.3+90);s+=`<g transform="translate(${x} ${y}) rotate(${rot})">${k===0?'<path d="M-4-5h8v10h-8z" fill="none" stroke-width="2"/>':k===1?'<path d="M0-6L5 0L0 6L-5 0z"/>':'<circle r="2.600"/>'}</g>`}return`<g fill="${cor}" stroke="${cor}">${s}</g>`}
function mandala5(uid){
  return`<g class="mandala"><circle cx="150" cy="150" r="215" fill="url(#${uid}fundo)"/>
  <g transform="translate(150 150)"><g class="giraA"><circle r="200" fill="none" stroke="none"/><circle r="196" fill="none" stroke="${D2.ouro}" stroke-width="3.500"/><circle r="182" fill="none" stroke="${D2.ouro}" stroke-width="1.600"/>${gregaC(189,56,D2.ouro)}</g>
  <g class="giraB"><circle r="200" fill="none" stroke="none"/><circle r="160" fill="none" stroke="${D2.lil2}" stroke-width="2.400" stroke-dasharray="26 8 6 8"/>${runasC(148,24,D2.lil2)}<g opacity=".85">${simbolo(134,D2.lil2,D2.ouro,16)}</g></g></g></g>`;
}
function capuz5(uid){
  // capuz redondo, caindo sobre os ombros, com a ponta tombando para trás, dobras e sombra no rosto
  const atras=`<path d="M4 168C-2 96 26 28 86 4C104-4 124-2 138 10C178 36 202 98 196 168z" fill="#1F0A28" stroke="${D2.o}" stroke-width="3" stroke-linejoin="round"/>`;
  const frente=`<path d="M14 160C10 96 38 40 92 16C110 8 128 10 142 22C176 50 192 104 186 160L166 156C170 108 150 66 120 54C108 50 92 50 80 54C50 66 30 108 34 156z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M138 10C152 4 168 6 180 16C172 18 160 22 150 28z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.600" stroke-linejoin="round"/>
  <path d="M34 156C30 108 50 66 80 54C92 50 108 50 120 54C150 66 170 108 166 156" fill="none" stroke="${D2.ouro}" stroke-width="4.500" stroke-linecap="round"/>
  <path d="M54 46C66 36 80 30 94 28M152 60C166 80 176 104 178 132M30 110C28 90 34 70 44 56" fill="none" stroke="${D2.acai3}" stroke-width="4" stroke-linecap="round"/>
  <path d="M40 136C40 100 58 72 84 62M160 136C160 100 142 72 116 62" fill="none" stroke="#1F0A28" stroke-width="6" stroke-linecap="round" opacity=".7"/>`;
  return{atras,frente};
}
function cabeca5(uid){
  const c=capuz5(uid);
  const cab=TXP.cabeca.replace('<path d="M41 90c2-30 26-46 59-46s57 16 59 46c-14-14-34-20-59-20s-45 6-59 20z" fill="#C7D0DB"/>',`<path d="M41 90c2-30 26-46 59-46s57 16 59 46c-14-14-34-20-59-20s-45 6-59 20z" fill="url(#${uid}j)"/>`);
  const olhos=`<g class="so"><ellipse cx="74" cy="101" rx="24" ry="20" fill="#9B3BFF" opacity=".6" filter="url(#${uid}b)"/><ellipse cx="126" cy="101" rx="24" ry="20" fill="#9B3BFF" opacity=".6" filter="url(#${uid}b)"/><ellipse cx="74" cy="101" rx="15" ry="12" fill="#B45CFF"/><ellipse cx="126" cy="101" rx="15" ry="12" fill="#B45CFF"/><ellipse cx="74" cy="101" rx="9" ry="7" fill="#E2B8FF"/><ellipse cx="126" cy="101" rx="9" ry="7" fill="#E2B8FF"/><ellipse cx="74" cy="100" rx="4" ry="3" fill="#FFFFFF"/><ellipse cx="126" cy="100" rx="4" ry="3" fill="#FFFFFF"/></g><path d="M58 90q16-6 32 2M142 90q-16-6-32 2" fill="none" stroke="#1B1A20" stroke-width="8" stroke-linecap="round"/>`;
  const marcas=`<path d="M60 116l6 9 6-9M128 116l6 9 6-9" fill="none" stroke="#C98BFF" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/>`;
  return`${c.atras}${cab}${c.frente}${olhos}${marcas}<path d="M86 128c8 7 20 7 28 0" fill="none" stroke="#F1E6D2" stroke-width="4" stroke-linecap="round"/>${TXP.nariz}`;
}
function ombroOuro(x,y,rx,ry,a){return`<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="${rx}" ry="${ry}" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.600"/><path d="M${-rx*.9} ${ry*.3}A${rx} ${ry} 0 0 0 ${rx*.9} ${ry*.3}Q0 ${ry*.55} ${-rx*.9} ${ry*.3}z" fill="${D2.ouro2}"/><path d="M${-rx*.55} ${-ry*.45}Q0 ${-ry*.95} ${rx*.5} ${-ry*.5}" fill="none" stroke="#FFF0B8" stroke-width="3" stroke-linecap="round"/><path d="M${-rx*.6} ${ry*.05}H${rx*.6}" stroke="${D2.acai2}" stroke-width="3" stroke-linecap="round"/></g>`}
function desperto5(uid="d5"){
  const defs=`<defs><radialGradient id="${uid}fundo"><stop offset="0" stop-color="#8E3FD0" stop-opacity=".55"/><stop offset=".6" stop-color="#561C93" stop-opacity=".35"/><stop offset="1" stop-color="#3A0F6A" stop-opacity="0"/></radialGradient><linearGradient id="${uid}col" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${D2.luz}" stop-opacity=".9"/><stop offset=".5" stop-color="${D2.lil}" stop-opacity=".35"/><stop offset="1" stop-color="${D2.lil}" stop-opacity="0"/></linearGradient><linearGradient id="${uid}j" gradientUnits="userSpaceOnUse" x1="0" y1="92" x2="0" y2="20"><stop offset="0" stop-color="#E3D2F5"/><stop offset="1" stop-color="#B57AE6"/></linearGradient><filter id="${uid}g" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#C27CF5" flood-opacity=".9"/></filter><filter id="${uid}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter><radialGradient id="${uid}m"><stop offset="0" stop-color="${D2.luz}" stop-opacity=".95"/><stop offset="1" stop-color="${D2.lil}" stop-opacity="0"/></radialGradient></defs>`;
  const coluna=`<path d="M92 460L118 -120H182L208 460z" fill="url(#${uid}col)" opacity=".5" filter="url(#${uid}b)"/>`;
  const riscos=`<g class="riscos">${[[30,6],[62,10],[96,4],[204,8],[238,12],[270,6],[16,14],[284,9]].map(([x,l],i)=>`<path class="sobe" style="--d:${-i*.55}s" d="M${x} 420v-${30+l*4}" stroke="${i%2?D2.lil2:D2.luz}" stroke-width="${i%3?2:3}" stroke-linecap="round" opacity=".8"/>`).join("")}</g>`;
  const chao=`<g class="chao" transform="translate(150 462) scale(1 .28)"><circle r="160" fill="${D2.lil}" opacity=".3" filter="url(#${uid}b)"/><g class="giraA">${simbolo(150,D2.ouro,D2.lil2,12)}</g></g>`;
  const casaco=`<path class="barra" d="M74 182C54 230 46 330 28 430C48 420 62 442 86 434C106 446 126 438 134 428L166 428C174 438 194 446 214 434C238 442 252 420 272 430C254 330 246 230 226 182z" fill="${D2.acai}" stroke="${D2.o}" stroke-width="3" stroke-linejoin="round"/><path d="M28 430C48 420 62 442 86 434C106 446 126 438 134 428M166 428C174 438 194 446 214 434C238 442 252 420 272 430" fill="none" stroke="${D2.ouro}" stroke-width="4.500" stroke-linecap="round"/><path d="M74 182C60 230 54 320 44 412M226 182C240 230 246 320 256 412" fill="none" stroke="${D2.acai3}" stroke-width="8" stroke-linecap="round"/>`;
  // pernas no traço do Supremo: calça clara grossa, faixas no tornozelo, pés evFoot apontando um pouco para baixo (flutuando)
  const P="#EDE7F1";
  const pernas=`${evM([126,298,34],[112,352,28],[114,398,21],0,P)}${evM([174,298,34],[188,352,28],[186,398,21],0,P)}${evL("M114 318L104 352M186 318L196 352M122 368L118 392M178 368L182 392","#C3B5CC",4.500)}<path d="M94 392h40l2 12H92zM166 392h40l2 12h-44z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.400" stroke-linejoin="round"/><g transform="translate(112 418) rotate(18)">${evFoot(0,0,20,-1)}</g><g transform="translate(188 418) rotate(-18)">${evFoot(0,0,20,1)}</g>`;
  const tronco=`${evT(176,96,246,50,288,56,24)}${evPeito(178,96,246,50,3)}`;
  const lapelas=`<path d="M92 172C80 200 82 250 96 294L118 296C110 250 112 206 124 180zM208 172C220 200 218 250 204 294L182 296C190 250 188 206 176 180z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.800" stroke-linejoin="round"/><path d="M118 296C110 250 112 206 124 180M182 296C190 250 188 206 176 180" fill="none" stroke="${D2.ouro}" stroke-width="4" stroke-linecap="round"/>`;
  const faixa=`<path d="M100 274Q150 290 200 274L201 298Q150 314 99 298z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.600"/>${marajoara(106,196,282,8,D2.ouro)}<path d="M160 294l8 44 12-4-6-40zM166 296l20 32 9-7-16-28z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.300" stroke-linejoin="round"/>`;
  const marca=`<g class="marca"><circle cx="150" cy="222" r="24" fill="url(#${uid}m)"/><path d="M156 204l-16 20h12l-8 18 18-22h-12z" fill="${D2.luz}" stroke="${D2.lil}" stroke-width="2" stroke-linejoin="round"/></g>`;
  const braE=`${evM([82,196,30],[54,248,24],[98,252,17],.75)}<path d="M66 250l26-6 4 14-26 6z" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const braD=`${evM([218,196,30],[252,238,24],[268,210,17],.75)}<path d="M250 226l16-14 10 10-16 14z" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const ombros=`${ombroOuro(84,184,32,22,-26)}${ombroOuro(216,184,32,22,26)}`;
  const circuloMao=`<g class="cmao"><circle cx="114" cy="222" r="42" fill="url(#${uid}m)" opacity=".55"/><g transform="translate(114 222)"><g class="giraB">${simbolo(36,D2.ouro,D2.lil2,8)}</g></g></g>`;
  const faiscas=`<g class="arcos" fill="none" stroke-linecap="round" stroke-linejoin="round">${["M290 190l14-10-2 10 14-6","M294 208l18 2-8 6 16 4","M286 172l6-16 4 9 8-12"].map((p,i)=>`<g class="ry" style="--d:${-i*.6}s"><path d="${p}" stroke="#A158E0" stroke-width="7" opacity=".85"/><path d="${p}" stroke="#FFFFFF" stroke-width="2.400"/></g>`).join("")}</g><circle class="bo" cx="282" cy="200" r="16" fill="${D2.lil}" opacity=".5" filter="url(#${uid}b)"/>`;
  const gola=`<path d="M100 178C88 156 92 136 104 124C110 140 120 152 134 160L150 156L166 160C180 152 190 140 196 124C208 136 212 156 200 178C184 172 116 172 100 178z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="3" stroke-linejoin="round"/><path d="M104 124C110 140 120 152 134 160L150 156L166 160C180 152 190 140 196 124" fill="none" stroke="${D2.ouro}" stroke-width="3.500" stroke-linejoin="round"/>`;
  const cabeca=`<g transform="translate(150 112) scale(.82) translate(-100 -98)">${cabeca5(uid)}</g>`;
  const corpo=`<g filter="url(#${uid}g)">${casaco}${pernas}${tronco}${lapelas}${faixa}${braE}${pataAberta(112,244,1.1,-8,uid)}${braD}${pataAberta(278,204,1.1,70,uid)}${ombros}${gola}${cabeca}</g>`;
  return`<svg class="txg supremo desperto" viewBox="-78 -96 456 612" aria-hidden="true">${defs}${mandala5(uid)}${coluna}${riscos}${chao}<g class="sc flut">${corpo}${marca}${circuloMao}${faiscas}</g></svg>`;
}
/* Forma desperta, sexta versão (30/12 17h04): ombreiras de placas que acompanham o ombro, capuz com a ponta presa no próprio contorno,
   braçadeiras alinhadas com o antebraço. O resto igual à quinta versão. */
function ombreira(x,y,a,d){ // d = 1 esquerda, -1 direita (espelho); três placas em leque, a de cima maior
  const pl=(w,h,dy,f,f2)=>`<path d="M${-w} ${dy}C${-w} ${dy-h} ${w} ${dy-h} ${w} ${dy}C${w*.6} ${dy+h*.32} ${-w*.6} ${dy+h*.32} ${-w} ${dy}z" fill="${f}" stroke="${D2.o}" stroke-width="2.500" stroke-linejoin="round"/><path d="M${-w*.82} ${dy+1}C${-w*.5} ${dy+h*.22} ${w*.5} ${dy+h*.22} ${w*.82} ${dy+1}" fill="none" stroke="${f2}" stroke-width="2.600" stroke-linecap="round"/>`;
  return`<g transform="translate(${x} ${y}) rotate(${a}) scale(${d} 1)">${pl(26,20,30,D2.ouro2,"#C97A1C")}${pl(30,26,16,D2.ouro,D2.ouro2)}${pl(34,34,0,D2.ouro,D2.ouro2)}<path d="M-22-10C-10-20 10-20 22-10" fill="none" stroke="#FFF0B8" stroke-width="3" stroke-linecap="round"/><path d="M-12-4h6v-4h6v4h6" fill="none" stroke="${D2.acai2}" stroke-width="2.200"/></g>`;
}
function bracadeira(cx,cy,ang,r){ // faixa no antebraço, perpendicular ao braço, com duas linhas e uma pedra lilás
  return`<g transform="translate(${cx} ${cy}) rotate(${ang})"><rect x="-8" y="${-r-3}" width="16" height="${2*r+6}" rx="4" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.400"/><path d="M-3 ${-r}V${r}M3 ${-r}V${r}" stroke="${D2.ouro2}" stroke-width="1.800"/><circle r="4" fill="${D2.lil}" stroke="${D2.o}" stroke-width="1.600"/><circle cx="-1.2" cy="-1.2" r="1.300" fill="#fff"/></g>`;
}
function desperto6(uid="d6"){
  let s=desperto5(uid);
  // ombreiras novas
  s=s.replace(ombroOuro(84,184,32,22,-26)+ombroOuro(216,184,32,22,26),ombreira(80,186,-28,1)+ombreira(220,186,28,-1));
  // braçadeiras: troca as duas faixas tortas por faixas alinhadas
  s=s.replace(`<path d="M66 250l26-6 4 14-26 6z" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.400" stroke-linejoin="round"/>`,bracadeira(84,251,Math.atan2(252-248,98-54)*57.3,20));
  s=s.replace(`<path d="M250 226l16-14 10 10-16 14z" fill="${D2.ouro}" stroke="${D2.o}" stroke-width="2.400" stroke-linejoin="round"/>`,bracadeira(263,219,Math.atan2(210-238,268-252)*57.3,20));
  // capuz: tira a ponta solta e faz o contorno de trás terminar numa dobra presa
  s=s.replace(`<path d="M138 10C152 4 168 6 180 16C172 18 160 22 150 28z" fill="${D2.acai2}" stroke="${D2.o}" stroke-width="2.600" stroke-linejoin="round"/>`,`<path d="M120 12C134 14 146 22 152 34" fill="none" stroke="${D2.acai3}" stroke-width="4" stroke-linecap="round"/>`);
  s=s.replace(`<path d="M4 168C-2 96 26 28 86 4C104-4 124-2 138 10C178 36 202 98 196 168z" fill="#1F0A28"`,`<path d="M4 168C-2 96 26 30 84 6C100 0 118 0 132 8C176 34 202 98 196 168z" fill="#1F0A28"`);
  s=s.replace(`<path d="M14 160C10 96 38 40 92 16C110 8 128 10 142 22C176 50 192 104 186 160L166 156`,`<path d="M14 160C10 96 38 40 90 16C106 10 124 10 140 20C176 46 192 104 186 160L166 156`);
  return s;
}
/* Teimoso Soberano (30/12, nome e desenho escolhidos por ele): acima do Teimoso Supremo; Lenda em todas as matérias com ficha (NC, MG e FT). Cada desenho ganha ids próprios. */
/* Armadura dourada de leão do Teimoso Soberano (31/12, escolha dele: Leão desperto, sem orelhas). Desenho nosso: leão estilizado + grafismo marajoara, sem capacete de leão.
   Só acrescenta peças por cima do desperto6 (juba atrás, peitoral, fivela, ombreiras com leão, cotoveleiras, joelheiras, grevas, tufos de juba no capuz); não tira nada. Sem verde. */
const AO={o:"#0F0E14",a:"#FFC94D",b:"#E79A32",c:"#FFE9A8",d:"#FFF6D2",e:"#B9761E",gr:"#8A5414"};
const arc=(cx,cy,r,a)=>[fN(cx+r*Math.cos(a*Math.PI/180)),fN(cy+r*Math.sin(a*Math.PI/180))];
function leao(x,y,r,rot=0){ // rosto de leão estilizado, centrado em x y
  let juba="";const n=14;for(let i=0;i<n;i++){const a=i/n*360-90,a2=a+180/n;const[p1x,p1y]=arc(0,0,r,a),[q1x,q1y]=arc(0,0,r*.7,a2-180/n*.9),[q2x,q2y]=arc(0,0,r*.7,a2+180/n*.9);juba+=`${i?"":"M"+q1x+" "+q1y}Q${p1x} ${p1y} ${q2x} ${q2y}`}
  const f=v=>fN(v*r/20);
  return`<g transform="translate(${x} ${y}) rotate(${rot})"><path d="${juba}z" fill="${AO.b}" stroke="${AO.o}" stroke-width="${f(1.6)}" stroke-linejoin="round"/><circle r="${f(14.5)}" fill="${AO.a}" stroke="${AO.o}" stroke-width="${f(1.4)}"/>
  <path d="M${f(-10)} ${f(-4)}C${f(-10)} ${f(-13)} ${f(10)} ${f(-13)} ${f(10)} ${f(-4)}C${f(10)} ${f(6)} ${f(5)} ${f(12)} 0 ${f(12)}C${f(-5)} ${f(12)} ${f(-10)} ${f(6)} ${f(-10)} ${f(-4)}z" fill="${AO.c}" stroke="${AO.gr}" stroke-width="${f(1.2)}"/>
  <path d="M${f(-7)} ${f(-3)}l${f(4)} ${f(-1.6)}M${f(7)} ${f(-3)}l${f(-4)} ${f(-1.6)}" stroke="${AO.gr}" stroke-width="${f(1.8)}" stroke-linecap="round"/>
  <path d="M${f(-3)} ${f(2)}h${f(6)}l${f(-3)} ${f(3.4)}z" fill="${AO.gr}"/><path d="M0 ${f(5.4)}v${f(2)}M${f(-4)} ${f(8.5)}q${f(4)} ${f(2.4)} ${f(8)} 0" fill="none" stroke="${AO.gr}" stroke-width="${f(1.2)}" stroke-linecap="round"/>
  <path d="M${f(-11)} ${f(-12)}q${f(-1)} ${f(-5)} ${f(4)} ${f(-6)}M${f(11)} ${f(-12)}q${f(1)} ${f(-5)} ${f(-4)} ${f(-6)}" fill="none" stroke="${AO.o}" stroke-width="${f(1.4)}" stroke-linecap="round"/></g>`;
}
function jubaColar(){ // placas em chama atrás da cabeça e dos ombros
  const cx=150,cy=150;let back="",front="";
  const angs=[];for(let a=124;a<=252;a+=12)angs.push(a);for(let a=-72;a<=56;a+=12)angs.push(a);
  for(const a of angs){const side=Math.abs(((a+360)%360)-180)<90?1:0;const u=Math.abs(Math.sin(a*Math.PI/180)),L=a>200||a<-20?112-u*14:122;
    const sw=a>90?1:-1,p=(r,da)=>arc(cx,cy,r,a+da).join(" ");
    back+=`<path d="M${p(56,-11)}Q${p(L-14,-9+sw*3)} ${p(L+10,sw*9)}Q${p(L-6,9+sw*5)} ${p(56,11)}z" fill="${AO.b}" stroke="${AO.o}" stroke-width="2.200" stroke-linejoin="round"/>`;
    front+=`<path d="M${p(54,-6)}Q${p(L-28,-6+sw*2)} ${p(L-8,sw*7)}Q${p(L-24,6+sw*4)} ${p(54,6)}z" fill="${AO.a}"/><path d="M${p(60,0)}L${p(L-20,sw*5)}" stroke="${AO.d}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`}
  return`<g class="arj">${back}${front}</g>`;
}
function peitoral(){ // placa do peito com raios de juba em volta do símbolo do raio (que continua por cima)
  let raios="";for(let i=0;i<16;i++){const a=i/16*360;raios+=`M${arc(150,222,29,a).join(" ")}L${arc(150,222,i%2?36:40,a).join(" ")}`}
  return`<g class="arp"><path d="M108 176C128 170 172 170 192 176C196 206 194 240 186 262Q150 276 114 262C106 240 104 206 108 176z" fill="${AO.a}" stroke="${AO.o}" stroke-width="2.800" stroke-linejoin="round"/>
  <path d="M114 182C132 178 168 178 186 182C189 206 188 236 182 256Q150 268 118 256C112 236 111 206 114 182z" fill="none" stroke="${AO.b}" stroke-width="3"/>
  <path d="M112 196Q150 186 188 196" fill="none" stroke="${AO.e}" stroke-width="2"/>${marajoara(118,184,188,6,AO.e)}
  <circle cx="150" cy="222" r="30" fill="${D2.acai2}" stroke="${AO.o}" stroke-width="2.200"/><circle cx="150" cy="222" r="25" fill="none" stroke="${AO.b}" stroke-width="2"/><path d="${raios}" stroke="${AO.a}" stroke-width="3" stroke-linecap="round"/>
  <path d="M120 236C126 250 138 258 150 260C162 258 174 250 180 236" fill="none" stroke="${AO.c}" stroke-width="2.400" stroke-linecap="round" opacity=".9"/></g>`;
}
const fivela=()=>leao(150,287,15);
function joelheira(x,y,d){return`<g transform="translate(${x} ${y}) rotate(${d*-8})"><path d="M-17-14C-12-22 12-22 17-14C20-2 14 12 0 18C-14 12-20-2-17-14z" fill="${AO.a}" stroke="${AO.o}" stroke-width="2.400" stroke-linejoin="round"/><path d="M-11-12C-6-17 6-17 11-12" fill="none" stroke="${AO.d}" stroke-width="2.200" stroke-linecap="round"/>${leao(0,0,10)}</g>`}
function cotovelo(x,y,a){return`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-14 2C-14-10-6-16 0-16S14-10 14 2C8 8-8 8-14 2z" fill="${AO.a}" stroke="${AO.o}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-8-6Q0-12 8-6" fill="none" stroke="${AO.d}" stroke-width="2" stroke-linecap="round"/><path d="M-10 2l3 8M0 4v9M10 2l-3 8" stroke="${AO.o}" stroke-width="2.600" stroke-linecap="round"/><path d="M-10 2l3 8M0 4v9M10 2l-3 8" stroke="${D2.garra}" stroke-width="1.400" stroke-linecap="round"/></g>`}
function grevas(){return[[114,388,-1],[186,388,1]].map(([x,y,d])=>`<g transform="translate(${x} ${y})"><path d="M-17-10H17L15 6H-15z" fill="${AO.a}" stroke="${AO.o}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-14-4H14" stroke="${AO.b}" stroke-width="2.400"/><path d="M-8-10l4 6 4-6 4 6 4-6" fill="none" stroke="${AO.e}" stroke-width="1.600"/></g>`).join("")}
function franjaCapuz(){ // tufos de juba dourada na borda do capuz, no lugar onde fica a linha dourada (a linha continua)
  const pts=[[36,150],[33,128],[36,106],[44,86],[56,70],[70,58],[86,51],[100,50],[114,51],[130,58],[144,70],[156,86],[164,106],[167,128],[164,150]];let t="";
  for(let i=0;i<pts.length;i++){const[x,y]=pts[i],ang=Math.atan2(y-112,x-100);const ox=fN(x+Math.cos(ang)*14),oy=fN(y+Math.sin(ang)*14),px=fN(-Math.sin(ang)*6),py=fN(Math.cos(ang)*6);
    t+=`<path d="M${fN(x-px)} ${fN(y-py)}Q${fN(ox-px*.6)} ${fN(oy-py*.6)} ${ox} ${oy}Q${fN(ox+px*.6)} ${fN(oy+py*.6)} ${fN(x+px)} ${fN(y+py)}z" fill="${i%2?AO.b:AO.a}" stroke="${AO.o}" stroke-width="1.800" stroke-linejoin="round"/>`}
  return t;
}
function soberanoLeao(uid){
  let s=desperto6(uid);
  const tr=evT(176,96,246,50,288,56,24);
  const pre=(alvo,add)=>{const i=s.indexOf(alvo);if(i<0)throw new Error("nao achei "+alvo.slice(0,40));s=s.slice(0,i)+add+s.slice(i)};
  const pos=(alvo,add)=>{const i=s.indexOf(alvo);if(i<0)throw new Error("nao achei "+alvo.slice(0,40));const j=s.indexOf("/>",i)+2;s=s.slice(0,j)+add+s.slice(j)};
  // juba atrás do tronco (fica por trás dos ombros e do capuz)
  pre(tr,grevas()+joelheira(112,350,-1)+joelheira(188,350,1)+jubaColar());
  pre(`<path d="M92 172C80 200`,peitoral());
  pos(`<path d="M160 294l8 44`,fivela());
  {
    const o1=ombreira(80,186,-28,1),o2=ombreira(220,186,28,-1);
    s=s.replace(o1,o1+leao(80,180,16,-28)).replace(o2,o2+leao(220,180,16,28));
    s=s.replace(ombreira(220,186,28,-1)+leao(220,180,16,28),"$&"+cotovelo(54,250,40)+cotovelo(252,238,-40));
  }
  {
    pos(`<path d="M34 156C30 108 50 66 80 54C92 50 108 50 120 54C150 66 170 108 166 156" fill="none" stroke="${D2.ouro}"`,franjaCapuz());
  }
  return s;
}
/* visual do Soberano (31/12, pedido dele): a armadura é uma skin a mais; o de antes (Clássico) continua e é o padrão. Escolha fica no aparelho.
   Travado: sombra sempre do Clássico e sem os botões; os botões aparecem junto com o título. */
const SOBSK=[["classico","Clássico"],["leao","Armadura de leão"]],sobSk=()=>le("central-estudos:sobsk")==="leao"?"leao":"classico";
const FRASE_SOB="O edital inteiro é seu";let sobN=0;const SOBERANO=(k=sobSk())=>{const u="sb"+(++sobN);if(k==="leao")try{return soberanoLeao(u)}catch(e){}return desperto6(u)};
const sobSkHTML=()=>`<div class="sobsk" role="group" aria-label="Visual do Teimoso Soberano"><p>Visual do Soberano</p>${SOBSK.map(([k,t])=>`<button type="button" id="b_sobsk_${k}" data-sobsk="${k}" aria-pressed="${sobSk()===k}"><span class="sbki">${SOBERANO(k).replace(/viewBox="[^"]*"/,'viewBox="44 -5 210 210"')}</span><b>${t}</b></button>`).join("")}</div>`;
const fichasTodas=()=>[...new Set(MAT.map(mid).filter(id=>/^(NC|MG|FT)\d\d$/.test(id)))];

/* o texugo do Teimoso Supremo: desenho nosso, com aura e raios. Com menos movimento no aparelho, tudo parado. */

function resumo(){
  const pts=pontosDe(),mp=matsProva(),niv={};for(const c of new Set([...mp.l,...Object.keys(pts)]))if(MAT.some(m=>mid(m)===c))niv[c]=nivelDe(c,pts);
  const p={tot:Math.round(D.tentativas.reduce((a,t)=>a+Math.max(0,(t.acertos||0)-(t.acertosNoChute||0)),0)),lendas:Object.values(niv).filter(n=>n===5).length};
  const med=MED.map(m=>{const g=guardada(m.id),v=Math.min(m.m,m.v(p));return{...m,v:g?m.m:v,ok:!!g||v>=m.m,em:g?.em}});
  const sv=mp.l.filter(c=>niv[c]===5).length,sg=guardada("teimoso-supremo");
  const ft=fichasTodas(),bv=ft.filter(c=>nivelDe(c,pts)===5).length,bg=guardada("teimoso-soberano");
  const supOk=!!sg||mp.l.length>0&&sv===mp.l.length,dz=diasEstudo().length,pend=D.erros.filter(e=>e.tipo!=="acerto no chute"&&revDe(e).etapa<3).length,rz=guardada("revanche-zerada"),zer=!!rz||!!sg&&pend===0;
  const sims=D.tentativas.filter(t=>t.simulado&&t.total).sort((x,y)=>(x.quando||"")<(y.quando||"")?1:-1).slice(0,3),spc=sims.length?Math.round(sims.reduce((n,t)=>n+Math.max(0,(t.acertos||0)-(t.acertosNoChute||0)),0)/sims.reduce((n,t)=>n+t.total,0)*100):null;
  const reg=[{t:"Ser Teimoso Supremo",ok:supOk},{t:"Lenda em todas as matérias com ficha",ok:ft.length>0&&bv===ft.length,s:bv+" de "+ft.length},{t:"100 dias estudados no total",ok:dz>=100,s:Math.min(dz,100)+" de 100"},{t:"Zerar a Revanche depois de virar Supremo",ok:zer,s:sg?pend+" erro"+(pend===1?"":"s")+" pendente"+(pend===1?"":"s"):"depois do Supremo"},{t:"80% nos últimos 3 simulados",ok:sims.length>=3&&spc>=80,s:sims.length<3?sims.length+" de 3 simulados":spc+"%"}];
  return{pts,mp,niv,med,zer,rz,sup:{v:sv,m:mp.l.length,ok:supOk,em:sg?.em},sob:{v:bv,m:ft.length,ok:!!bg||reg.every(x=>x.ok),em:bg?.em,reg}};
}
let conT=null;
/* grava o que acabou de sair e comemora uma vez, com o maior feito na frente; no meio de um quiz, espera acabar */
function conqConfere(){
  clearTimeout(conT);conT=setTimeout(()=>{
    if(play&&!play.fim)return;
    const r=resumo(),em=new Date().toISOString(),pri=!D.conquistas.length,nv=[],gr=[];
    if(r.zer&&!r.rz){D.conquistas=D.conquistas.concat({id:"revanche-zerada",em});salva()}
    const poe=(id,d,f)=>{gr.push([id,d]);nv.push(f)};
    if(r.sob.ok&&!r.sob.em)poe("teimoso-soberano",{em},{o:10,t:"Teimoso Soberano!",s:FRASE_SOB,a:SOBERANO(),big:true,sob:true});
    if(r.sup.ok&&!r.sup.em)poe("teimoso-supremo",{em},{o:9,t:"Teimoso Supremo!",s:FRASE,a:SUPREMO,big:true});
    for(const[c,n]of Object.entries(r.niv)){const g=guardada("nivel-"+c);if(n>1&&n>(g?.n||1))poe("nivel-"+c,{n,em:{...g?.em,[n]:em}},{o:n,t:NIV[n].n+"!",s:"Novo nível em "+nomeF(c),a:evo(n),big:n===5})}
    for(const m of r.med)if(m.ok&&!m.em)poe(m.id,{em},{o:m.big?4:1.5,t:m.t,s:m.f||m.d,a:m.ins?insignia(m,true):medalha(m,true),big:m.big});
    if(!gr.length)return;nv.sort((a,b)=>b.o-a.o);
    if(nv.some(x=>x.big))GX.ouro.ganha();
    const fz=(...a)=>nv.some(x=>x.sob)?(GX.expansao(),setTimeout(()=>VISUAL.festa(...a),3900)):VISUAL.festa(...a);
    if(pri&&nv.length>1)fz(nv.length+" conquistas!","Pelo que você já estudou. Veja no texugo do topo",2200,{a:medalha(MED[4],true),som:"nivel"});
    else fz(nv[0].t,nv[0].s+(nv.length>1?` (e mais ${nv.length-1})`:""),2200,{a:nv[0].a,som:"nivel"});
    for(const[id,d]of gr)D.conquistas=D.conquistas.filter(x=>x.id!==id).concat({id,...d});salva();
  },700);
}
const medalha=(m,ok)=>`<span class="med ${ok?"ok":""}" aria-hidden="true"><svg viewBox="0 0 24 24">${m.sec&&!ok?'<path d="M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.1"/>':MIC[m.i]}</svg></span>`;

/* ---------- medalhas com tamanho padrão (31/12, pedido dele) ----------
   No quadro, cada medalha tem o mesmo tamanho: medalha, nome (até 2 linhas) e data ou progresso. Tocar abre a janelinha #medf com a descrição inteira, a frase especial e o Compartilhar.
   Secreta ainda não ganha continua com "???". MEDV = "A" (só nome e data no quadro) ou "B" (descrição cortada em 2 linhas e Compartilhar no quadro). */
const MEDV="A";
const medQd=m=>m.ok?(m.em?br(diaLocal(m.em)):"agora"):m.sec?"Secreta":`${m.v.toLocaleString("pt-BR")} de ${m.m.toLocaleString("pt-BR")}`;
const medCel=m=>{const s=m.sec&&!m.ok,t=s?"???":esc(m.t),bt=`<button type="button" class="medb" data-med="${esc(m.id)}" aria-haspopup="dialog" aria-label="${s?"Medalha secreta":esc(m.t)}, ${m.ok?"conquistada em "+medQd(m):s?"ainda não descoberta":medQd(m)}. Ver detalhes">${medalha(m,m.ok)}<b>${t}</b>${MEDV==="B"?`<span class="md">${s?"Continue estudando":esc(m.d)}</span>`:""}<em>${medQd(m)}</em></button>`;
  return`<li class="${m.ok?"ok":""}">${bt}${MEDV==="B"&&m.ok&&(m.sec||MIC[m.i])?botSh(m.id,m.t):""}</li>`};
function abreMed(id){
  const m=resumo().med.find(x=>x.id===id);if(!m)return;
  let d=document.getElementById("medf");if(!d){d=document.createElement("dialog");d.id="medf";d.setAttribute("aria-labelledby","medft");document.body.append(d);
    d.addEventListener("click",e=>{if(e.target===d)return d.close();const b=e.target.closest("button");if(!b)return;if(b.dataset.medx)return d.close();if(b.dataset.sh){d.close();abreImagem(b.dataset.sh)}})}
  const s=m.sec&&!m.ok,pc=Math.round(m.v/m.m*100);d.className=m.ok?"ok":"";
  d.innerHTML=`<div class="mfi">${medalha(m,m.ok)}<h2 id="medft" tabindex="-1">${s?"Medalha secreta":esc(m.t)}</h2><p class="md">${s?"Ainda não descoberta. Continue estudando que ela aparece.":esc(m.d)}</p>${m.ok&&m.f?`<p class="fr">${esc(m.f)}</p>`:""}${m.ok?`<p class="qd">Conquistada em ${medQd(m)}</p>`:s?"":`<div class="qp">${barraP(pc,"Caminho até "+m.t)}<p>${medQd(m)}</p></div>`}<div class="row">${m.ok&&(m.sec||MIC[m.i])?botSh(m.id,m.t):""}<button type="button" class="btn" data-medx="1">Fechar</button></div></div>`;
  d.showModal();d.querySelector("h2").focus();
}
/* a conquista mais perto de sair: a de maior parte já feita */
function maisPerto(r){
  const l=r.med.filter(m=>!m.ok&&!m.sec&&m.v).map(m=>({k:m.v/m.m,t:m.t,s:`${m.v} de ${m.m}`,m}));
  for(const c of r.mp.l){const n=r.niv[c],p=r.pts[c]?.p||0;if(n<5&&p&&p<NIV[n+1].p)l.push({k:p/NIV[n+1].p,t:NIV[n+1].n+" em "+nomeF(c),s:`${p} de ${NIV[n+1].p} pontos`,n:n+1})}
  return l.sort((a,b)=>b.k-a.k)[0];
}
function pertoLinha(){
  const x=maisPerto(resumo());if(!x)return"";
  return`<button type="button" class="prox perto" data-conq="1">${x.m?medalha(x.m):`<span class="med tx" aria-hidden="true">${evIm(x.n,true)}</span>`}<span><b>${esc(x.t)}</b><span class="nc">Conquista mais perto: ${x.s}</span></span><i aria-hidden="true">›</i></button>`;
}
/* palco da evolução: mostra grande o nível tocado; de saída, o mais alto que a pessoa já tem */
let evSel=0;
const evN0=r=>evSel||Math.max(1,...Object.values(r.niv)),evPalco=n=>`${evo(n)}<p><b>${NIV[n].n}</b><span>${NIV[n].f}</span></p>`;
const conqHTML=()=>{
  const r=resumo(),s=r.sup,mm=r.med.filter(m=>!m.ins),ins=r.med.filter(m=>m.ins),ok=mm.filter(m=>m.ok).length,out=Object.keys(r.niv).filter(c=>!r.mp.l.includes(c)).sort();
  const lin=c=>{const n=r.niv[c],p=r.pts[c]||{p:0},px=NIV[n+1],de=NIV[n].p,pc=px?Math.max(0,Math.min(100,Math.round((p.p-de)/(px.p-de)*100))):100;
    return`<div class="nv">${evIm(n,true)}<div class="grow"><strong>${esc(nomeF(c))}</strong><span class="muted">${NIV[n].n}${px?p.p>=px.p&&n===4?`: falta chegar a 80% de acerto (agora ${p.pc??0}%)`:`, ${p.p} de ${px.p} pontos para ${px.n}`:""}</span>${px?barraP(pc,"Caminho até "+px.n):""}</div>${n>1?botSh("nivel-"+c,NIV[n].n+" em "+nomeF(c)):""}</div>`};
  const cel=medCel;
  const b=r.sob;return`<div class="card sup ${s.ok?"ok":""}">${SUPREMO}<div><h2>Teimoso Supremo</h2><p>${s.ok?FRASE+".":"O título dourado. Chegue a Lenda em todas as matérias da sua próxima prova do cronograma."}</p>${s.ok?`<p class="muted">${s.em?"Desde "+br(diaLocal(s.em)):""}</p>${botSh("teimoso-supremo","Teimoso Supremo")}`:s.m?`${barraP(Math.round(s.v/s.m*100),"Matérias no nível Lenda")}<p class="muted">${s.v} de ${s.m} matérias${r.mp.g?" de "+esc(r.mp.g.curto||r.mp.g.nome):""}</p>`:""}</div></div>
  <div class="card sob ${b.ok?"ok vazio":""}">${GX.sob(SOBERANO(b.ok?sobSk():"classico"))}<div><h2>Teimoso Soberano</h2>${b.ok?sobSkHTML():""}<p>${b.ok?FRASE_SOB+".":"O título roxo, acima do Supremo. Pede cinco coisas:"}</p>${b.ok?`<p class="muted">${b.em?"Desde "+br(diaLocal(b.em)):""}</p>${botSh("teimoso-soberano","Teimoso Soberano")}<button type="button" class="btn sm gxbexp" data-gxexp="1">Expansão de domínio</button>`:`<ul class="gxreg">${b.reg.map(x=>`<li class="${x.ok?"ok":""}"><span aria-hidden="true">${x.ok?"✓":"○"}</span><span>${esc(x.t)}${x.s&&!x.ok?`<small>${esc(x.s)}</small>`:""}</span><span class="sr">${x.ok?"feito":"falta"}</span></li>`).join("")}</ul>`}</div></div>
  <button type="button" class="btn main duo semb" data-sh="semana">Compartilhar minha semana <small>imagem pronta para status e stories</small></button>
  <div class="card"><h2>Medalhas <span class="nc">${ok} de ${mm.length}</span></h2><p class="muted medh">Toque numa medalha para ver os detalhes.</p><ul class="meds v${MEDV.toLowerCase()}">${mm.slice().sort((a,b)=>b.ok-a.ok).map(cel).join("")}</ul></div>
  <div class="card"><h2>Insígnias <span class="nc">${ins.filter(m=>m.ok).length} de ${ins.length}</span></h2><p class="muted">Dias seguidos de estudo. A folga do cronograma não quebra a sequência.</p><ul class="insl">${ins.map(m=>`<li>${insignia(m,m.ok)}<b>${esc(m.t)}</b><span>${m.m} dias seguidos</span>${m.ok?`<em>${m.em?br(diaLocal(m.em)):"agora"}</em>`:`<em>${m.v} de ${m.m}</em>`}</li>`).join("")}</ul></div>
  ${GX.ouro.estado().ganho?`<div class="card ourob"><p><b>Modo dourado</b><br><span class="muted">Prêmio das conquistas grandes</span></p><button type="button" class="btn sm" data-gxouro="1" aria-pressed="${GX.ouro.estado().on}">${GX.ouro.estado().on?"Desligar":"Ligar"}</button></div>`:""}
  <div class="card"><h2>Nível por matéria</h2>${premioHTML(s,s.m?`Falta: Lenda em ${s.m-s.v} de ${s.m} matérias${r.mp.g?" de "+esc(r.mp.g.curto||r.mp.g.nome):""}`:"Falta: criar o cronograma com a sua prova, no Início")}<div class="evs" id="evs">${evPalco(evN0(r))}</div><div class="skins" role="group" aria-label="Skin do texugo"><p class="muted">Skin do texugo, vale em todo lugar onde ele aparece</p><div class="skr">${SKINS.map(([k,t])=>`<button type="button" id="b_skin_${k}" data-skin="${k}" aria-pressed="${skinAtual()===k}">${evIm(evN0(r),false,k)}<b>${t}</b></button>`).join("")}</div></div><ol class="trilha">${NIV.slice(1).map((x,i)=>`<li><button type="button" id="b_ev${i+1}" data-ev="${i+1}" aria-pressed="${evN0(r)===i+1}">${evIm(i+1)}<b>${x.n}</b><span>${i?x.p+" pts":"início"}</span></button></li>`).join("")}</ol><p class="muted">Cada acerto vale 1 ponto, sem contar chute. Na missão da semana, vale 2 ou 3. Lenda pede também 80% de acerto nas últimas respostas. Nível ganho não se perde.</p>${r.mp.l.map(lin).join("")}${out.length?`<details class="dob" ${abertos.has("nvout")?"open":""} data-ab="nvout"><summary class="muted">Matérias de outras provas (${out.length})</summary>${out.map(lin).join("")}</details>`:""}</div>`;
};

/* ---------- aba Meu Texugo (31/12, pedido dele): Desempenho e Conquistas numa aba só ----------
   Abre pelo texugo redondo do cabeçalho (#btx, ao lado da engrenagem). Os endereços antigos #desempenho e #conquistas caem aqui, na seção certa.
   Topo: texugo com a skin, maior nível, barra até o próximo, contagem e troca de skin. Depois: pular para Ficha, Conquistas ou Números; ficha de personagem; conquistas; números. */
const mtSec=(id,t,s)=>`<div class="mtsec mtfixo" id="mt-${id}"><h3>${t}</h3>${s?`<p>${s}</p>`:""}</div>`;
function mtNivel(r){
  let b=null;for(const[c,n]of Object.entries(r.niv)){const p=r.pts[c]?.p||0;if(!b||n>b.n||n===b.n&&p>b.p)b={c,n,p}}
  if(!b)b={c:null,n:1,p:0};const px=NIV[b.n+1],de=NIV[b.n].p,pc=px?Math.max(0,Math.min(100,Math.round((b.p-de)/(px.p-de)*100))):100;
  return{...b,px,pc};
}
let mtAlvo=null;
/* aba Meu Texugo, organização (31/12, ele pediu "Todas"): ficha só com o hexágono (cada ponta tocável), Seu nível num bloco só (palco, fileira, quanto falta, Como subir), títulos em trilha, medalhas e insígnias em abas com as ganhas primeiro */
let mtTab="med";
function mtMonta(dc,ch,b,barraF,nomeF_){
  const tit=(e,t)=>{const h=e.querySelector("h2");return!!h&&h.textContent.startsWith(t)},um=(l,f)=>{const e=l.find(f);return e?e.outerHTML:""};
  let ficha="";const fp=dc.find(e=>e.matches(".fp"));
  if(fp){const ats=fp.querySelector(".ats"),svg=fp.querySelector("svg.fpr");
    if(svg&&ats&&!ats.querySelector(".trav"))[...svg.querySelectorAll("text:not(.n)")].forEach((t,i)=>{const bt=ats.querySelector(`[data-at="${i}"]`);if(!bt)return;
      const x=+t.getAttribute("x"),y=+t.getAttribute("y"),an=t.getAttribute("text-anchor"),cx=an==="start"?x+36:an==="end"?x-36:x,on=bt.getAttribute("aria-pressed")==="true";
      const a=document.createElementNS("http://www.w3.org/2000/svg","a");a.setAttribute("data-at",i);a.setAttribute("tabindex","0");a.setAttribute("role","button");a.setAttribute("aria-pressed",on);a.setAttribute("aria-label",bt.textContent.replace(/\s+/g," ").trim());a.setAttribute("class","atp"+(on?" on":""));
      const rc=document.createElementNS("http://www.w3.org/2000/svg","rect");rc.setAttribute("x",cx-44);rc.setAttribute("y",y-21);rc.setAttribute("width",88);rc.setAttribute("height",48);rc.setAttribute("rx",12);a.appendChild(rc);svg.appendChild(a)});
    if(ats)ats.remove();ficha=fp.outerHTML}
  let nivel="",premio="";const nv=ch.find(e=>tit(e,"Nível por matéria"));
  if(nv){nv.querySelector(".skins")?.remove();const pr=nv.querySelector(".premio");if(pr){premio=`<div class="card mtpremio">${pr.outerHTML}</div>`;pr.remove()}
    const regra=[...nv.querySelectorAll(":scope>p")].find(p=>/Cada acerto/.test(p.textContent)),evs=nv.querySelector(".evs"),tri=nv.querySelector(".trilha");
    const lin=[...nv.querySelectorAll(":scope>.nv")].map(e=>e.outerHTML).join(""),dob=nv.querySelector(":scope>details");
    const falta=b&&b.px?`<div class="mtfal">${barraF(b.pc,"Caminho até "+b.px.n)}<p><b>Faltam ${b.px.p-b.p} pontos</b> para ${b.px.n}${b.c?` em ${esc(nomeF_(b.c))}`:""}</p></div>`:"";
    nivel=`<div class="card mtniv"><h2>Seu nível</h2><div class="mtpal">${evs?evs.outerHTML:""}${tri?tri.outerHTML:""}</div>${falta}${regra?`<details class="mtcomo"><summary>Como subir de nível</summary><p>${regra.innerHTML}</p></details>`:""}${lin?`<details class="mtcomo mtpm"><summary>Por matéria <span>${nv.querySelectorAll(".nv").length} matérias</span></summary>${lin}${dob?dob.outerHTML:""}</details>`:dob?dob.outerHTML:""}</div>`}
  const sup=um(ch,e=>e.matches(".sup")),sob=um(ch,e=>e.matches(".sob"));
  const tt=sup||sob?`<div class="mttit">${sup}<div class="mtseta" aria-hidden="true"><i></i><span>Depois do Supremo</span><i></i></div>${sob}${premio}</div>`:premio;
  let mi="";const med=ch.find(e=>tit(e,"Medalhas")),ins=ch.find(e=>tit(e,"Insígnias"));
  if(med||ins){const parte=(c,sel,okf)=>{const u=c&&c.querySelector(sel);if(!u)return{ok:"",no:"",n:0,t:0,cls:""};const l=[...u.children];const ok=l.filter(okf),no=l.filter(x=>!okf(x));return{ok:ok.map(x=>x.outerHTML).join(""),no:no.map(x=>x.outerHTML).join(""),n:ok.length,t:l.length,cls:u.className}};
    const M=parte(med,"ul.meds",x=>x.classList.contains("ok")),I=parte(ins,"ul.insl",x=>!!x.querySelector(".ins.ok"));
    const pn=(k,P,vz,nt)=>`<div class="mtpn" id="mtpn-${k}" role="tabpanel" data-mtpn="${k}"${mtTab===k?"":" hidden"}>${nt}${P.ok?`<ul class="${P.cls}">${P.ok}</ul>`:`<p class="mtvz">${vz}</p>`}${P.no?`<details class="mtver"><summary>Ver todas <span>${P.t-P.n} ainda travadas</span></summary><ul class="${P.cls}">${P.no}</ul></details>`:""}</div>`;
    mi=`<div class="card mtmi"><h2>Medalhas e insígnias</h2><div class="mtabs" role="tablist" aria-label="Medalhas e insígnias"><button type="button" role="tab" data-mtab="med" aria-controls="mtpn-med" aria-selected="${mtTab==="med"}">Medalhas<span>${M.n} de ${M.t}</span></button><button type="button" role="tab" data-mtab="ins" aria-controls="mtpn-ins" aria-selected="${mtTab==="ins"}">Insígnias<span>${I.n} de ${I.t}</span></button></div>${pn("med",M,"Nenhuma medalha ainda. A primeira sai quando você fecha um dia do cronograma.",'<p class="muted medh">Toque numa medalha para ver os detalhes.</p>')}${pn("ins",I,"Nenhuma insígnia ainda. Estude 3 dias seguidos para ganhar a primeira.",'<p class="muted">Dias seguidos de estudo. A folga do cronograma não quebra a sequência.</p>')}</div>`}
  return{ficha,nivel,tit:tt,mi};
}
function mtAba(k){mtTab=k;app.querySelectorAll("[data-mtab]").forEach(x=>x.setAttribute("aria-selected",x.dataset.mtab===k));app.querySelectorAll("[data-mtpn]").forEach(x=>x.hidden=x.dataset.mtpn!==k)}
app.addEventListener("keydown",e=>{const a=e.target;if((e.key==="Enter"||e.key===" ")&&a&&a.matches&&a.matches("a.atp")){e.preventDefault();a.dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
V.texugo=()=>{
  const r=resumo(),b=mtNivel(r),okM=r.med.filter(m=>!m.ins&&m.ok).length,totM=r.med.filter(m=>!m.ins).length,okI=r.med.filter(m=>m.ins&&m.ok).length;
  const des=document.createElement("div");des.innerHTML=desHTML();const con=document.createElement("div");con.innerHTML=conqHTML();
  const ch=[...con.children],dc=[...des.children],tit=(e,t)=>{const h=e.querySelector("h2");return!!h&&h.textContent.startsWith(t)},um=(l,f)=>{const e=l.find(f);return e?e.outerHTML:""};
  const hero=`<div class="card mthero mtfixo">
   <div class="mtx">${evo(b.n)}</div>
   <div class="mti"><span class="mtk">Meu Texugo</span><h2>${r.sob.ok?"Teimoso Soberano":r.sup.ok?"Teimoso Supremo":NIV[b.n].n}</h2><p class="mtm">${b.c?`Seu maior nível, em ${esc(nomeF(b.c))}`:"Faça quizzes para subir de nível"}</p>
    ${b.px?`${barraP(b.pc,"Caminho até "+b.px.n)}<p class="mtf"><b>${b.p} de ${b.px.p} pontos</b> para ${b.px.n}</p>`:`<p class="mtf"><b>Nível máximo</b> nesta matéria</p>`}</div>
   <div class="mtchips"><span>${okM} de ${totM} medalhas</span><span>${plural(diasEstudo().length,"dia estudado","dias estudados")}</span><span>${plural(okI,"insígnia","insígnias")}</span></div>
   <div class="mtsk" role="group" aria-label="Skin do texugo, vale em todo lugar onde ele aparece">${SKINS.map(([k,t])=>`<button type="button" data-skin="${k}" aria-pressed="${skinAtual()===k}">${evIm(b.n,true,k)}<b>${t}</b></button>`).join("")}</div></div>
  <div class="mtpulos mtfixo" role="group" aria-label="Pular para"><button type="button" data-mtv="mt-ficha">Ficha</button><button type="button" data-mtv="mt-conq">Conquistas</button><button type="button" data-mtv="mt-num">Números</button></div>`;
  const M_=mtMonta(dc,ch,b,barraP,nomeF);
  app.innerHTML=hero+`<div id="mt-ficha" class="mtfixo mtanc"></div>`+M_.ficha
   +mtSec("conq","Conquistas","Seu nível, os títulos, as aprovações, as medalhas e as insígnias.")
   +M_.nivel+M_.tit+ttCard()+M_.mi+um(ch,e=>e.matches(".ourob"))+um(ch,e=>e.matches(".semb"))
   +mtSec("num","Números","Tudo sai dos seus quizzes e do cronograma.")
   +dc.filter(e=>!e.matches(".fp")).map(e=>e.outerHTML).join("");
  mtEspia();document.documentElement.style.setProperty("--hh",document.querySelector("header").offsetHeight+"px");
  if(mtAlvo){const a=mtAlvo;mtAlvo=null;setTimeout(()=>mtVai(a),0)}
};
/* botões Ficha, Conquistas e Números: o dourado segue a parte que está na tela, ao tocar e ao rolar (31/12, pedido dele) */
const MT_SEC=["mt-ficha","mt-conq","mt-num"];let mtEspT=0;
function mtMarca(id){app.querySelectorAll(".mtpulos [data-mtv]").forEach(x=>x.setAttribute("aria-current",x.dataset.mtv===id?"true":"false"))}
function mtEspia(){if(view!=="texugo")return;const p=app.querySelector(".mtpulos");if(!p)return;const lim=p.getBoundingClientRect().bottom+12;let at=MT_SEC[0];for(const id of MT_SEC){const e=document.getElementById(id);if(e&&e.getBoundingClientRect().top<=lim)at=id}if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)at=MT_SEC[MT_SEC.length-1];mtMarca(at)}
addEventListener("scroll",()=>{if(!mtEspT)mtEspT=requestAnimationFrame(()=>{mtEspT=0;mtEspia()})},{passive:true});
function mtVai(id){const c=document.getElementById(id);if(!c)return;mtMarca(id);const p=app.querySelector(".mtpulos");scrollTo({top:Math.max(0,c.getBoundingClientRect().top+scrollY-document.querySelector("header").offsetHeight-(p?p.offsetHeight:0)-6)})}
const btxVB=n=>{const[x,y,w]=EVB[n].split(" ").map(Number),s=w*1.42;return`${(x+w/2+3-s/2).toFixed(1)} ${(y+w/2+3-s/2).toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}`};
/* botão com título: Teimoso Supremo (dourado) ou Soberano (roxo) aparecem no lugar do texugo do nível, com uma coroa no selo; viewBox mira a cabeça de cada desenho */
const btxTit=r=>r.sob.ok?"sob":r.sup.ok?"sup":"";
const BTXC=`<svg viewBox="0 0 24 24" width="11" height="11"><path d="M3 18V7l5 4 4-7 4 7 5-4v11z" fill="currentColor"/></svg>`;
const btxImg=(t,n)=>t==="sob"?SOBERANO().replace(/viewBox="[^"]*"/,`viewBox="44 -5 210 210"`):t==="sup"?SUPREMO.replace(/viewBox="[^"]*"/,`viewBox="25 -196 254 254"`):evo(n,true).replace(`viewBox="${EVB[n]}"`,`viewBox="${btxVB(n)}"`);
/* o texugo redondo do cabeçalho: rosto do maior nível, com o número do nível; fica antes da engrenagem */
function txBotao(){
  try{let e=document.getElementById("btx");const top=document.querySelector(".top"),g=top&&(top.querySelector(".gxeng")||document.getElementById("bsom"));if(!top)return;
    if(!e){e=document.createElement("a");e.id="btx";e.href="#texugo"}
    if(g&&e.nextElementSibling!==g)g.before(e);else if(!g&&!e.isConnected)top.append(e);
    const r=resumo(),b=mtNivel(r),t=btxTit(r);e.classList.toggle("tsup",t==="sup");e.classList.toggle("tsob",t==="sob");e.setAttribute("aria-label","Meu Texugo: "+(t==="sob"?"Teimoso Soberano":t==="sup"?"Teimoso Supremo":NIV[b.n].n+", nível "+b.n+" de 5"));e.innerHTML=`<span class="btxi">${btxImg(t,b.n)}</span><b class="mtlv" aria-hidden="true">${t?BTXC:b.n}</b>`;
    e.toggleAttribute("aria-current",view==="texugo");if(view==="texugo")e.setAttribute("aria-current","page")}catch(x){}
}
/* ---------- compartilhar em imagem ----------
   Desenha na hora uma imagem em pé (1080x1920) da semana ou de uma conquista, para status e stories. Nada é enviado: a imagem fica no aparelho até a pessoa tocar em Compartilhar ou Salvar.
   Só entra coisa boa e nada pessoal: dias estudados, questões feitas e conquistas. Nunca notas, nome da pessoa nem a prova que ela vai fazer (no nível entra só o nome da matéria, sem a cidade).
   O compartilhar do celular pode ser barrado dentro do Claude; aí o botão some e fica o Salvar (capacidade downloads), e segurar o dedo na imagem também salva. */
/* o que a pessoa fez, para a imagem (em MED está como pedido) */
const MEDF={"primeira-remada":"1 dia de estudo fechado","mare-cheia":"7 dias de estudo fechados","rio-acima":"25 dias de estudo fechados",embalo:"5 dias seguidos de estudo","cem-certeiras":"100 questões certas","mil-certeiras":"1.000 questões certas",gabaritou:"Um quiz inteiro sem errar",revanche:"30 questões difíceis vencidas","missao-cumprida":"3 missões da semana completas",tempestade:"5 treinos relâmpago","casca-grossa":"5 simulados feitos","estante-cheia":"5 fichas lidas até o fim","primeira-lenda":"Nível Lenda em uma matéria",respawn:"De volta aos estudos","antes-do-sol":"Um quiz antes das 6 da manhã",virada:"Chegou a 90% em uma matéria difícil"};
Object.assign(MIC,{cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M8.5 14.5l2.2 2.2 4.5-4.5"/>',cem:'<path d="M3.5 9.5L6 7.5V17"/><rect x="8.6" y="7.5" width="5.2" height="9.5" rx="2.6"/><rect x="15.6" y="7.5" width="5.2" height="9.5" rx="2.6"/>',trofeu:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9.5 17h5"/>',livros:'<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M15.5 5.5l3.4-.9 2.9 14.6-3.4.9z"/>',lapis:'<path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M12.5 6.5l5 5"/><path d="M3 21h10"/>',cartas:'<rect x="3" y="7" width="12" height="14" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v12"/><path d="M7 12h4M7 15.5h4"/>',coruja:'<path d="M5 9c0-3 3-5 7-5s7 2 7 5v6c0 3-3 6-7 6s-7-3-7-6z"/><circle cx="9.3" cy="10.5" r="2.2"/><circle cx="14.7" cy="10.5" r="2.2"/><path d="M12 13.2l-1 1.4h2zM5.5 5.5l2 2M18.5 5.5l-2 2"/>',saud:'<path d="M8 22.5C7.6 20.4 7 18.6 6 17.2L2.6 13.4c-.8-.9.3-2.2 1.3-1.6L6.6 13.6 3.8 4.2a2.45 2.45 0 0 1 4.7-1.4l2.8 8.6c.3.7 1.1.7 1.4 0l2.8-8.6a2.45 2.45 0 0 1 4.7 1.4L18 13c-.4 3.6-.8 6.6-1.5 9.5"/><path d="M6.15 3.5l1.6 4.9M17.85 3.5l-1.6 4.9"/>'});
/* medalhas novas e insígnias (31/12, ideia 2 aprovada por ele). big = conquista grande: deixa o app dourado por 24 horas. f = frase que aparece quando sai. ins = insígnia do foguinho (dias seguidos), mostrada numa fileira própria em Conquistas. */
MED.push(
  {id:"trinta-dias",i:"cal",t:"Mês de estudo",d:"Estude em 30 dias diferentes",m:30,v:()=>diasEstudo().length},
  {id:"cem-dias",i:"cem",t:"Centenário",d:"Estude em 100 dias diferentes",m:100,big:true,v:()=>diasEstudo().length},
  {id:"maratonista",i:"livros",t:"Maratonista",d:"Termine 50 quizzes",m:50,v:()=>lotes(()=>true)},
  {id:"revanche-total",i:"volta",t:"Revanche total",d:"Vença 100 erros nas três revisões",m:100,v:()=>D.erros.filter(e=>e.tipo!=="acerto no chute"&&revDe(e).etapa>=3).length},
  {id:"biblioteca",i:"livro",t:"Biblioteca",d:"Leia 15 fichas até o fim",m:15,v:()=>Object.values(D.leituras).filter(l=>l&&l.fim).length},
  {id:"marca-texto",i:"lapis",t:"Marca-texto",d:"Grife 20 trechos nas fichas",m:20,v:()=>D.grifos.length},
  {id:"cartas-na-mesa",i:"cartas",t:"Cartas na mesa",d:"Responda 100 flashcards diferentes",m:100,v:()=>Object.values(D.flash||{}).reduce((n,m)=>n+Object.keys(m||{}).length,0)},
  {id:"panteao",i:"trofeu",t:"Panteão",d:"Chegue a Lenda em 5 matérias",m:5,big:true,v:p=>p.lendas},
  {id:"coruja",i:"coruja",t:"Coruja",d:"Terminou um quiz depois da meia-noite",m:1,sec:true,v:()=>D.tentativas.some(t=>{const h=horaDe(t);return h>=0&&h<3})?1:0},
  {id:"eu-tenho-a-forca",i:"saud",t:"Eu tenho a força",d:"Estudou no sábado e no domingo do mesmo fim de semana",f:"Que a teimosia esteja contigo",m:1,sec:true,v:()=>{const s=new Set(diasEstudo());return[...s].some(d=>{const x=new Date(d+"T12:00:00");if(x.getDay()!==6)return false;x.setDate(x.getDate()+1);return s.has(x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"))})?1:0}},
  ...[[3,"Lamparina"],[7,"Lampião"],[15,"Tocha"],[30,"Fogueira",1],[60,"Chama de açaí",1],[100,"Aura de aprovado",1]].map(([n,t,big])=>({id:"ins-"+n,i:"fogo",t,d:`Estude ${n} dias seguidos (folga não quebra)`,m:n,ins:true,big:!!big,v:maiorSeq}))
);
Object.assign(MEDF,{"trinta-dias":"30 dias de estudo","cem-dias":"100 dias de estudo",maratonista:"50 quizzes terminados","revanche-total":"100 questões difíceis vencidas",biblioteca:"15 fichas lidas até o fim","marca-texto":"20 trechos grifados","cartas-na-mesa":"100 flashcards respondidos",panteao:"Nível Lenda em 5 matérias",coruja:"Um quiz depois da meia-noite","eu-tenho-a-forca":"Que a teimosia esteja contigo","ins-3":"3 dias seguidos de estudo","ins-7":"7 dias seguidos de estudo","ins-15":"15 dias seguidos de estudo","ins-30":"30 dias seguidos de estudo","ins-60":"60 dias seguidos de estudo","ins-100":"100 dias seguidos de estudo"});
/* insígnia: escudo com a chama e o número de dias; dourada quando sai */
const insignia=(m,ok)=>`<span class="ins ${ok?"ok":""}" aria-hidden="true"><svg viewBox="0 0 48 56"><path class="es" d="M24 2l20 7v17c0 14-9 23-20 28C13 49 4 40 4 26V9z"/><path class="ch" d="M24 11c1.6 6 9 8.6 9 16a9 9 0 0 1-18 0c0-4.5 3-6 3-10.5 3 1.5 4.5 3 4.5 6 1.5-3 1.5-7.5 1.5-11.5z"/><text x="24" y="49" text-anchor="middle">${m.m}</text></svg></span>`;
const IW=1080,IH=1920;
const svgImg=(s,wd,ht,css="")=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error("svg"));i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s.replace(/<svg /,`<svg xmlns="http://www.w3.org/2000/svg" `).replace(/ (width|height)="[\d.]+"(?=[^>]*aria-hidden)/g,"").replace(/<svg ([^>]*)>/,`<svg $1 width="${wd}" height="${ht}">${css?`<style>${css}</style>`:""}`))});
function semanaDados(ini){
  const fim=addD(ini,6),ds=diasEstudo().filter(d=>d>=ini&&d<=fim),q=D.tentativas.filter(t=>t.data>=ini&&t.data<=fim).reduce((n,t)=>n+(t.total||0),0);
  const c=D.conquistas.reduce((n,x)=>n+(x.id.startsWith("nivel-")?Object.values(x.em||{}):[x.em]).filter(v=>typeof v==="string"&&diaLocal(v)>=ini&&diaLocal(v)<=fim).length,0);
  return{ini,fim,ds,q,c};
}
async function pintaBase(){
  await Promise.all(['800 100px Poppins','700 60px Poppins','600 40px Inter'].map(f=>document.fonts.load(f,"Ganbá 0123").catch(()=>{})));
  const cv=document.createElement("canvas");cv.width=IW;cv.height=IH;const x=cv.getContext("2d"),g=x.createLinearGradient(0,0,0,IH);g.addColorStop(0,"#2B1034");g.addColorStop(.5,"#5A256F");g.addColorStop(.8,"#8A3F7C");g.addColorStop(1,"#2B1034");x.fillStyle=g;x.fillRect(0,0,IW,IH);
  /* brilho e sol baixo, mata, rio e canoa no pé */
  const b=x.createRadialGradient(IW*.74,1530,40,IW*.74,1530,520);b.addColorStop(0,"#FFC94DAA");b.addColorStop(1,"#FFC94D00");x.fillStyle=b;x.fillRect(0,900,IW,760);x.fillStyle="#FFC94D";x.beginPath();x.arc(IW*.74,1560,112,0,7);x.fill();
  x.fillStyle="#1F0A28";x.beginPath();x.moveTo(0,1640);for(let i=0;i<=18;i++)x.quadraticCurveTo(i*60+30,1540-(i%3)*16,(i+1)*60,1602-(i%2)*14);x.lineTo(IW,1660);x.lineTo(0,1660);x.fill();
  const r=x.createLinearGradient(0,1640,0,IH);r.addColorStop(0,"#6B2F78");r.addColorStop(1,"#240C2D");x.fillStyle=r;x.fillRect(0,1640,IW,280);x.fillStyle="#FFC94DCC";[[1664,190],[1692,140],[1722,170],[1754,90]].forEach(([y,l])=>{x.beginPath();x.roundRect(IW*.74-l/2,y,l,7,4);x.fill()});
  x.drawImage(await svgImg(VISUAL.canoa,418,253),70,1540,418,253);
  const m=document.querySelector(".marca"),l=document.querySelector(".lema svg");
  if(m){const k=e=>{const v=e.viewBox.baseVal;return v.width/v.height},hm=150,wm=hm*k(m);x.drawImage(await svgImg(m.outerHTML,wm,hm,"path{fill:#fff}path+path{fill:#FFC94D}"),(IW-wm)/2,130,wm,hm);if(l){const wl=wm*.985,hl=wl/k(l);x.drawImage(await svgImg(l.outerHTML,wl,hl,"path{fill:#FFC94D}"),(IW-wl)/2,300,wl,hl)}}
  x.textAlign="center";x.textBaseline="alphabetic";return{cv,x};
}
/* texto centralizado que quebra em linhas e encolhe se não couber; devolve o y de baixo */
function escreve(x,t,y,f,tam,cor,max=900,ln=2){
  let l;for(;;tam-=4){x.font=f.replace("#",tam);l=[""];for(const p of t.split(" ")){const n=(l.at(-1)+" "+p).trim();if(x.measureText(n).width>max&&l.at(-1))l.push(p);else l[l.length-1]=n}if(l.length<=ln&&l.every(s=>x.measureText(s).width<=max)||tam<28)break}
  x.fillStyle=cor;for(const s of l){x.fillText(s,IW/2,y);y+=tam*1.22}return y;
}
async function imagemSemana(ini){
  const d=semanaDados(ini),{cv,x}=await pintaBase(),n=d.ds.length;
  escreve(x,"Minha semana",560,"700 #px Poppins",64,"#fff");escreve(x,br5(d.ini)+" a "+br5(d.fim),626,"600 #px Inter",40,"#E7DBEB");
  x.font="800 330px Poppins";x.fillStyle="#FFC94D";x.fillText(n,IW/2,940);escreve(x,n===1?"dia de estudo":"dias de estudo",1015,"700 #px Poppins",62,"#fff");
  ["S","T","Q","Q","S","S","D"].forEach((c,i)=>{const cx=150+i*130,on=d.ds.includes(addD(ini,i));x.beginPath();x.arc(cx,1130,50,0,7);x.fillStyle=on?"#FFC94D":"#FFFFFF1F";x.fill();if(on){x.strokeStyle="#4C215D";x.lineWidth=11;x.lineCap=x.lineJoin="round";x.beginPath();x.moveTo(cx-20,1132);x.lineTo(cx-5,1148);x.lineTo(cx+22,1114);x.stroke()}x.font="700 34px Poppins";x.fillStyle="#E7DBEB";x.fillText(c,cx,1226)});
  const l=[[d.q,d.q===1?"questão feita":"questões feitas"],[d.c,d.c===1?"conquista":"conquistas"]].filter(a=>a[0]);
  l.forEach(([v,t],i)=>{const cx=l.length===1?IW/2:IW*(i?.72:.28);x.font="800 92px Poppins";x.fillStyle="#fff";x.fillText(v.toLocaleString("pt-BR"),cx,1370);x.font="600 38px Inter";x.fillStyle="#E7DBEB";x.fillText(t,cx,1424)});
  return cv;
}
async function imagemConquista(k){
  const{cv,x}=await pintaBase(),aura=c=>{const g=x.createRadialGradient(IW/2,780,60,IW/2,780,430);g.addColorStop(0,c);g.addColorStop(1,"#FFC94D00");x.fillStyle=g;x.fillRect(0,350,IW,860)};aura("#FFC94D66");let t,s,sob;
  if(k==="teimoso-soberano"){aura("#B45CFF66");x.drawImage(await svgImg(SOBERANO(),540,724),270,440,540,724);t="Teimoso Soberano";s=FRASE_SOB;sob="Título roxo"}
  else if(k==="teimoso-supremo"){x.drawImage(await svgImg(SUPREMO,690,750),195,420,690,750);t="Teimoso Supremo";s=FRASE;sob="Título dourado"}
  else if(k.startsWith("nivel-")){const c=k.slice(6),n=resumo().niv[c]||1;x.drawImage(await svgImg(evo(n),580,690),250,465,580,690);t=NIV[n].n;s="em "+(deF(c)||nomeF(c)).replace(/^d[aeo]s? /,"").replace(/ de Marituba$/,"");sob="Novo nível"}
  else{const m=MED.find(y=>y.id===k);if(!m)throw Error("conquista");const g=x.createRadialGradient(470,700,20,540,780,250);g.addColorStop(0,"#FFF6D2");g.addColorStop(.5,"#FFC94D");g.addColorStop(1,"#D98A1E");x.fillStyle="#FFE9A8";x.beginPath();x.arc(540,800,262,0,7);x.fill();x.fillStyle="#C97A1C";x.beginPath();x.arc(540,800,250,0,7);x.fill();x.fillStyle=g;x.beginPath();x.arc(540,800,234,0,7);x.fill();
    x.drawImage(await svgImg(`<svg viewBox="0 0 24 24" fill="none" stroke="#4C215D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MIC[m.i]}</svg>`,270,270),405,665,270,270);t=m.t;s=MEDF[k]||m.d;sob="Conquista desbloqueada"}
  escreve(x,sob,1210,"600 #px Inter",40,"#E7DBEB");const y=escreve(x,t,1306,"800 #px Poppins",96,"#FFC94D",960,1);escreve(x,s,y-8,"600 #px Inter",44,"#fff",860,2);return cv;
}
let shF=null,shAlvo=null,shN=0;
async function abreImagem(k){
  const card=k==="card-texugo";if(card&&!resumo().sup.ok)return;shAlvo=k;const n=++shN,sem=k.startsWith("semana"),ini=sem?k.slice(7)||semHoje():"",ant=addD(semHoje(),-7),nome=sem?"ganba-semana-"+ini+".png":card?"ganba-card-do-texugo.png":"ganba-"+k+".png";shF=null;
  folha.innerHTML=`<div class="fi"><h2 id="ftit" tabindex="-1">${sem?"Sua semana em imagem":card?"Seu card do texugo":"Sua conquista em imagem"}</h2>${sem?`<div class="op" role="group" aria-label="Qual semana"><button type="button" data-sh="semana-${semHoje()}" aria-pressed="${ini===semHoje()}">Esta semana</button><button type="button" data-sh="semana-${ant}" aria-pressed="${ini===ant}">Semana passada</button></div>`:""}<div class="fv" id="fprev">${card?`<div class="pcard big">${cardCamadas(CARD_ALT)}</div>`:"<span>Desenhando…</span>"}</div><p class="msg" id="fmsg" role="status"></p><div class="row"><button type="button" class="btn main" id="fcomp" hidden>Compartilhar</button><button type="button" class="btn main" id="fsalv" disabled>${card?"Salvar como wallpaper":"Salvar imagem"}</button><button type="button" class="btn" id="ffecha">Fechar</button></div><p class="muted">${card?"Imagem em pé, do tamanho da tela do celular, para usar de fundo.":"Sem erros, notas nem dados seus. Só sai daqui se você compartilhar ou salvar."}</p></div>`;
  if(!folha.open)folha.showModal();document.getElementById("ftit").focus({preventScroll:true});
  try{
    const cv=await(sem?imagemSemana(ini):card?imagemCard():/^(aprovado|empossado)-/.test(k)?imagemTitulo(k):imagemConquista(k)),bl=await new Promise(r=>cv.toBlob(r,"image/png"));if(n!==shN||!folha.open)return;if(!bl)throw 0;
    shF=new File([bl],nome,{type:"image/png"});const im=new Image();im.alt=sem?"Imagem da semana: "+semanaDados(ini).ds.length+" dias de estudo":"Imagem da conquista";im.src=cv.toDataURL("image/png");if(!card)document.getElementById("fprev").replaceChildren(im);
    let pode=false;try{pode=!!navigator.canShare?.({files:[shF]})&&!shNao}catch(e){}document.getElementById("fcomp").hidden=!pode;const sv=document.getElementById("fsalv");sv.disabled=false;sv.classList.toggle("main",!pode);
  }catch(e){if(n===shN&&folha.open)document.getElementById("fprev").innerHTML="<span>Não deu para desenhar a imagem neste aparelho.</span>"}
}
let shNao=false;
folha.addEventListener("click",async ev=>{
  if(ev.target===folha)return;const b=ev.target.closest("button"),m=document.getElementById("fmsg");if(!b)return;
  if(b.id==="ffecha")return;if(b.dataset.sh)return abreImagem(b.dataset.sh);if(!shF)return;
  if(b.id==="fcomp"){try{await navigator.share({files:[shF]});m.textContent="Pronto."}catch(e){if(e?.name==="AbortError")return;shNao=true;b.hidden=true;document.getElementById("fsalv").classList.add("main");m.textContent="Aqui o celular não abriu o compartilhar. Salve a imagem e poste pela galeria."}return}
  if(b.id==="fsalv"){try{const a=document.createElement("a"),u=URL.createObjectURL(shF);a.href=u;a.download=shF.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);m.textContent="Imagem salva. Procure na pasta de downloads ou na galeria."}catch(e){m.textContent="Não salvou por aqui. Tire um print da imagem."}}
});
folha.addEventListener("close",()=>{shN++;shF=null});
const SETA_SH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500L12 3.500l4 4M5 12v7h14v-7"/></svg>',botSh=(k,t)=>`<button type="button" class="shb" data-sh="${esc(k)}" aria-label="Compartilhar ${esc(t)}">${SETA_SH}<span>Compartilhar</span></button>`;

/* ---------- card do texugo: prêmio do Teimoso Supremo (30/12, aprovado por ele) ----------
   Fica no topo do caminho dos níveis, em sombra, com cadeado e o que falta. Quem vira Teimoso Supremo vê o card revelado, com os raios piscando devagar, e pode salvar como wallpaper (1080x1920) ou compartilhar.
   Duas camadas em img/: card-base (o card sem o anel de raios) e card-raios (só os raios, fundo transparente); as -m têm metade do tamanho, para a tela. O wallpaper junta as duas grandes no canvas. Com menos movimento no aparelho, os raios ficam parados e acesos. */
const CARD_B="img/card-base-m.webp?v=57",CARD_R="img/card-raios-m.webp?v=57";
/* card animado (31/12): camadas de trás para a frente; a auréola gira, a capa balança, tatuagens e olhos pulsam, raios piscam e os círculos dos cantos da moldura giram. card-base (parado, com tudo) fica para a sombra e o wallpaper. */
const cardCamadas=(alt="")=>`<img src="img/card-fundo-m.webp?v=57" alt="${alt}" decoding="async"><img class="pa" src="img/card-aur-m.webp?v=57" alt="" decoding="async"><img class="pc" src="img/card-capa-m.webp?v=57" alt="" decoding="async"><img src="img/card-corpo-m.webp?v=57" alt="" decoding="async"><img class="pb" src="img/card-brilho-m.webp?v=57" alt="" decoding="async"><img class="pr" src="${CARD_R}" alt="" decoding="async"><img src="img/card-moldura-m.webp?v=57" alt="" decoding="async">${[1,2,3,4].map(i=>`<img class="cn c${i}" src="img/card-canto-m.webp?v=57" alt="" decoding="async">`).join("")}`;
const CARD_ALT="Card do texugo: o filhote em silhueta na frente e a forma final de raio roxo atrás";
function premioHTML(s,falta){
  const cad='<svg class="plk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  return s.ok?`<div class="premio ok"><button type="button" class="pcard" data-premio="1" aria-label="Abrir o card do texugo">${cardCamadas()}</button><div><h3>Card do texugo</h3><p>Seu prêmio de Teimoso Supremo.</p><button type="button" class="btn main sm" data-premio="1">Ver o card</button></div></div>`
  :`<div class="premio"><div class="pcard"><img src="${CARD_B}" alt="" decoding="async">${cad}</div><div><h3>No topo: o card do texugo</h3><p>Prêmio do Teimoso Supremo. Fica em sombra até você chegar lá.</p><p class="pf">${falta}</p></div></div>`;
}
const carrega=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error("img"));i.src=src});
async function imagemCard(){
  const b=await carrega("img/card-base.webp?v=57");
  const cv=document.createElement("canvas");cv.width=IW;cv.height=IH;const x=cv.getContext("2d");x.drawImage(b,0,0,IW,IH);return cv;
}

app.addEventListener("click",e=>{const m=e.target.closest("mark.gr");if(m&&!e.target.closest("a,button")&&getSelection()?.isCollapsed!==false)gAbre(m.dataset.gr);else if(e.target.closest("[data-gl]")){fichaMenu(false);gLista()}});
app.addEventListener("keydown",e=>{const m=e.target.closest?.("mark.gr");if(m&&(e.key==="Enter"||e.key===" ")){e.preventDefault();gAbre(m.dataset.gr)}});
V.ficha = () => {
  const c = fichaSel, d = fichaD[c];
  if (!d) {
    app.innerHTML = fichaErro === c ? `<div class="card"><h2>A ficha não abriu</h2><p>Confira a conexão e tente de novo.</p><div class="row"><button class="btn main" data-act="fdenovo">Tentar de novo</button><button class="btn" id="fvolta">‹ Voltar</button></div></div>`
      : `<div class="card" style="margin-top:14px"><button class="btn sm" id="fvolta">‹ Voltar</button><p class="muted" role="status">Abrindo a ficha ${esc(c)}…</p></div>`;
    if (fichaErro !== c) fichaBusca(c); return;
  }
  app.innerHTML = fichaHTML(d); fichaErros(d); ondas();
  document.getElementById("fvolta").textContent = parado ? "‹ Quiz" : "‹ Voltar";
  const i = fichaAlvo; fichaAlvo = "";
  if (i === "topo") { scrollTo({ top: 0 }); fichaRetoma(c); } else if (i && !fichaVai(i)) scrollTo({ top: 0 });
  gPinta(); fichaRola();
};

/* ---------- navegação ---------- */
let view = "inicio";
/* botão Mais do menu: abre por cima da página as abas que não cabem no celular; em tela larga as nove aparecem lado a lado e ele some (css) */
const nav = document.getElementById("nav"), nmais = document.getElementById("nmais"), nbotao = document.getElementById("nbotao");
function menuMais(abre, foco) {
  nmais.classList.toggle("aberto", abre); nbotao.setAttribute("aria-expanded", abre);
  if (foco) nbotao.focus();
}
const maisAberto = () => nmais.classList.contains("aberto");
nbotao.addEventListener("click", () => menuMais(!maisAberto()));
document.addEventListener("pointerdown", e => { if (maisAberto() && !nmais.contains(e.target)) menuMais(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && maisAberto()) menuMais(false, true); });
nmais.addEventListener("focusout", e => { if (e.relatedTarget && !nmais.contains(e.relatedTarget)) menuMais(false); });
/* ---------- ícone da aba pelas fases (aprovado por ele em 30/12): conta os dias estudados no TOTAL, nunca volta para trás.
   Começo = img/icone.svg; 50 dias = icone-f2.svg; 100 = icone-f3.svg; 200 = icone-f4.svg. O ícone do atalho no celular é o da instalação e não muda. */
const FASES = [[200, "f4"], [100, "f3"], [50, "f2"]];
let faseVista = "";
function iconeFase() {
  const n = diasEstudo().length, f = (FASES.find(x => n >= x[0]) || [0, ""])[1];
  if (f === faseVista) return; faseVista = f;
  const l = document.querySelector('link[rel="icon"]'); if (l) l.href = "img/icone" + (f ? "-" + f : "") + ".svg?v=39";
}
function render() {
  queueMicrotask(() => { try { document.dispatchEvent(new Event("ganba:tela")); } catch (e) {} });
  try { iconeFase(); } catch (e) {}
  try { conqConfere(); } catch (e) {}
  ouveFim();
  if (!gEl.hidden && !lendo()) gBarra(false);
  document.body.classList.toggle("lendo", lendo()); document.body.classList.toggle("jogando", !!play);
  const aba = view === "legenda" ? "materiais" : view.startsWith("quiz-") ? "quizzes" : view.startsWith("ficha-") ? "materiais" : view.startsWith("materiais-") ? "materiais" : view.startsWith("montar") ? "cronograma" : view;
  document.querySelectorAll("#nav a").forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + aba ? "page" : "false"));
  txBotao();
  document.getElementById("ntaf").hidden = view !== "taf" && !mostraTaf();
  const aq = nmais.querySelector('[aria-current="page"]'); nmais.classList.toggle("aqui", !!aq); document.getElementById("naqui").textContent = aq ? ", aberta agora: " + aq.textContent : "";
  if (play) return play.fc ? telaFc() : play.fim ? telaResultado() : telaQuestao();
  if (view.startsWith("quiz-")) { const q = quizPorHash(view.slice(5)); if (q) return V.quiz(q); view = "quizzes"; }
  if (view.startsWith("materiais-")) return V.materiais(view.slice(10));
  if (view.startsWith("montar")) return V.montar(view.slice(7));
  if (view.startsWith("ficha-")) return V.ficha();
  (V[view] || V.inicio)();
}
/* da ficha, voltar cai no mesmo lugar da tela anterior; quiz aberto espera em `parado` e continua de onde estava. history.state.g conta as telas do app: na primeira, o Voltar da ficha vai para Materiais */
try { history.scrollRestoration = "manual"; } catch (e) { }
let parado = null, hashAqui = null, peloMenu = false, telaN = -1; const ondeY = {};
function numeraTela() { const g = history.state ? history.state.g : -1, v = g < telaN; if (Number.isInteger(g) && g >= 0) { telaN = g; return v; } telaN++; try { history.replaceState({ g: telaN }, ""); } catch (e) { } return false; }
function voltaFicha() { if (telaN > 0) history.back(); else location.replace("#materiais"); }
function rota() {
  const h = decodeURIComponent(location.hash.slice(1)).toLowerCase(), f = fichaDoHash(h), daFicha = view.startsWith("ficha-"), menu = peloMenu, voltou = numeraTela(); peloMenu = false;
  if (lendo()) fichaGuarda(true);
  if (f) {
    if (!daFicha && hashAqui !== null) ondeY[hashAqui] = scrollY;
    if (play && !play.fc && play.yFicha === undefined) { if (!play.fim) { play.elapsed = tempo(); play.t0 = null; salvaProgresso(); } clearInterval(tick); parado = { h: hashAqui, play }; play = null; }
    else if (play) encerra();
    G = null; editDia = null; objEdit = false; view = h; hashAqui = h; fichaSel = f.c; fichaAlvo = f.s || "topo"; fichaErro = "";
    menuMais(false); return render();
  }
  if (play) encerra();
  let y = daFicha && voltou ? ondeY[h] || 0 : 0;
  if (parado) { const p = parado; parado = null; play = p.play; if (p.h === h && !menu) { if (!play.fim) play.t0 = Date.now(); } else { encerra(); y = 0; } }
  let nv = TABS.includes(h) ? h : h.startsWith("quiz-") || h.startsWith("materiais-") || h === "montar" || h.startsWith("montar-") ? h : "inicio";
  if (nv === "desempenho" || nv === "conquistas" || nv === "aprovacoes") { mtAlvo = nv === "desempenho" ? "mt-num" : nv === "aprovacoes" ? "mt-aprov" : "mt-conq"; nv = "texugo"; history.replaceState(history.state, "", "#texugo"); }
  if (!nv.startsWith("montar")) G = null;
  if (view === "cronograma" && nv !== "cronograma") editDia = null;
  view = nv; hashAqui = h; objEdit = false;
  menuMais(false); render(); scrollTo({ top: y });
}
/* ---------- colunas do computador (pedido dele, 31/12): o js/desktop.js lê só isto; a partir de 1200 px ele monta o menu em pé e os painéis da direita ---------- */
window.GANBA_LADO = {
  view: () => view, lendo: () => lendo(), ficha: () => fichaSel,
  provas: () => provasConta(), prazos: () => (meus() || {}).prazos || prazosFuturos(),
  diasAte: d => diasAte(d), br: d => br(d), fogo: () => fogo(), diasEstudo: () => diasEstudo().length,
  nivel: () => { const r = resumo(), b = mtNivel(r), t = btxTit(r); return { n: b.n, nome: t === "sob" ? "Teimoso Soberano" : t === "sup" ? "Teimoso Supremo" : NIV[b.n].n }; },
  poder: () => { const g = proxG(), x = g && estima(g); if (!x) return null; const d = mdHoje(g, x); return { id: g.id, nome: g.curto || g.nome, nivel: PWLV[pwNv(pwPoder(x))].n, missao: d ? { ganho: !!d.ganho, mat: pwCurto(nomeMat(d.c)) } : null }; },
  semana: () => { const m = missaoDe(semHoje()); if (!m || !lista(m.alvos).length) return null; const l = missaoAnda(m); return { pt: l.reduce((n, a) => n + a.n * a.v, 0), tot: l.reduce((n, a) => n + a.meta * a.v, 0), ok: l.every(a => a.ok) }; },
  quiz: c => !!quizPorHash(String(c).toLowerCase() + "-q"),
  secoes: c => lista((FICHAS.find(y => y && y.id === c) || {}).secoes), leitura: c => D.leituras[c] || null,
  grifos: c => gDe(c).map(g => ({ t: gTxt(g), s: (lista(g.p)[0] || {}).s || "", n: g.n || "" }))
};
addEventListener("hashchange", rota);
nav.addEventListener("click", e => { const a = e.target.closest("a"); if (a) peloMenu = true; if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); rota(); } });
function abre(s) { play = s; render(); scrollTo({ top: 0 }); }

/* ---------- ações ---------- */
app.addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b) return;
  const ds = b.dataset;
  if (play && play.fc) return fcClique(b);
  if (ds.mot || ds.motl) return motClique(b);
  if (ds.fsec) return void fichaVai(ds.fsec);
  if (ds.ferro) return fichaRefaz(ds.ferro);
  if (b.id === "fvolta") return voltaFicha();
  if (b.id === "fouv") return ouve();
  if (b.id === "fouvt") return ouve(app.querySelector(".lfs"));
  if (b.id === "fsecs") return fichaMenu(document.getElementById("flista").hidden);
  if (ds.act === "fdenovo") { fichaErro = ""; return render(); }
  if (ds.salto) {
    const c = app.querySelector(`[data-alvo="${ds.salto}"]`); if (!c) return;
    const d = ds.salto === "falta" && c.querySelector("details"); if (d) d.open = true;
    scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + scrollY - document.querySelector("header").offsetHeight - 10) });
    c.querySelector("h2").focus({ preventScroll: true }); return;
  }
  if (ds.hprova !== undefined) { contaMostra(+ds.hprova); return contaLiga(2); }
  if (ds.fcmat) { const x = FCS.find(y => y.id === ds.fcmat); if (x) comecaFc([x], x.titulo || nomeMat(x.id)); return; }
  if (ds.fcrev) { const e0 = D.estudos.find(x => x.id === ds.fcrev); if (e0) comecaFc(conjuntosRev(base(e0.id)), e0.titulo, e0.id); return; }
  if (ds.qrev) return comecaRev(ds.qrev);
  if (ds.qsec) { const [c, x] = ds.qsec.split("|"); return comecaSec(c, x.split(",")); }
  if (ds.mt) return cliqueMontar(ds.mt);
  if (ds.rdia) return comecaRevDia();
  if (ds.conq) { mtAlvo = "mt-conq"; if (view === "texugo") { render(); } else location.hash = "#texugo"; return; }
  if (ds.mtv) return mtVai(ds.mtv);
  if (ds.mtab) return mtAba(ds.mtab);
  if (ds.skin && !play) { guarda("central-estudos:skin", ds.skin); return render(); }
  if (ds.sobsk && !play) { guarda("central-estudos:sobsk", ds.sobsk); return render(); }
  if (ds.ev && !play) { evSel = +ds.ev; const e = document.getElementById("evs"); if (e) e.innerHTML = evPalco(evSel); app.querySelectorAll("[data-ev]").forEach(x => x.setAttribute("aria-pressed", x === b)); return; }
  if (ds.med && !play) return void abreMed(ds.med);
  if (ds.sh && !play) return void abreImagem(ds.sh);
  if (ds.premio && !play) return void abreImagem("card-texugo");
  if (ds.at !== undefined && !play) { atSel = atSel === +ds.at ? null : +ds.at; const y = scrollY; render(); scrollTo({ top: y }); app.querySelector(`[data-at="${ds.at}"]`)?.focus({ preventScroll: true }); return; }
  if (ds.sk && !play) { skSel = skSel === ds.sk ? null : ds.sk; const y = scrollY; render(); scrollTo({ top: y }); app.querySelector(`[data-sk="${ds.sk}"]`)?.focus({ preventScroll: true }); return; }
  if (ds.est && !play) { location.hash = "#materiais-" + ds.est; setTimeout(() => { const c = document.getElementById("estima"); if (c) { scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + scrollY - document.querySelector("header").offsetHeight - 10) }); c.querySelector("h2")?.focus({ preventScroll: true }); } }, 60); return; }
  if (ds.rel) return comecaRel();
  if (ds.mis !== undefined) return comecaMissao(+ds.mis);
  if (ds.rtam) { try { localStorage.setItem(KEY_TAM, ds.rtam); } catch (e) { } const y = scrollY; render(); scrollTo({ top: y }); app.querySelector(`[data-rtam="${ds.rtam}"]`)?.focus({ preventScroll: true }); return; }
  if (ds.feita || ds.desrev) {
    const e0 = D.estudos.find(x => x.id === (ds.feita || ds.desrev)); if (!e0) return; if (ds.desrev) tiraFeita(e0); else poeFeita(e0, null, 0, "mao"); const d = proxDe(e0).d, y = scrollY;
    salva(); render(); scrollTo({ top: y }); return aviso(ds.desrev ? "Última revisão desfeita." : "Revisão marcada." + (d ? " A próxima é em " + br5(d) + "." : "") + (view === "revisoes" ? "" : " Para desfazer, abra Revisões."));
  }
  if (ds.fz) { const [k, v] = ds.fz.split("|"); fz[k] = k === "n" ? +v : v; const y = scrollY; V.erros(); return scrollTo({ top: y }); }
  if (ds.act === "fazererros") { const its = errosEscolhidos().slice(0, fz.n).map(itemDoErro), t = MOT[fz.q] ? "Erros: " + MOT[fz.q].q.toLowerCase() : "Meus erros"; if (its.length) abre({ ...sessaoAvulsa(t, "revisao", its), qid: "ERROS", rot: t, volta: ["#erros", "Voltar aos erros"] }); return; }
  if (ds.play) { const [id, modo] = ds.play.split("|"); const q = QUIZ[id]; if (!q) return; if (D.progresso[id] && !confirm("Você tem este quiz em andamento. Começar de novo e descartar o andamento?")) return; delete D.progresso[id]; abre(novaSessao(q, modo)); salvaProgresso(); return; }
  if (ds.sim) { const [gid, m] = ds.sim.split("|"); return abrirSim(gid, m === "novo"); }
  if (ds.cont) { const q = QUIZ[ds.cont]; if (q) abre(novaSessao(q, "estudo", D.progresso[ds.cont])); return; }
  if (ds.final) { const g = GRUPOS.find(x => x.id === ds.final), its = g ? finalVenc(g).sort((a, b) => proxRev(a) < proxRev(b) ? -1 : 1).slice(0, 40).map(itemDoErro) : []; if (its.length) abre(sessaoAvulsa("Revanche", "revisao", its)); return; }
  if (ds.act === "revisar") { const its = D.erros.filter(vencido).sort((a, b) => proxRev(a) < proxRev(b) ? -1 : 1).slice(0, 40).map(itemDoErro); if (its.length) abre(sessaoAvulsa("Revisão rápida", "revisao", its)); return; }
  if (ds.apaga) { if (confirm("Apagar este registro do caderno?")) { D.erros = D.erros.filter(x => x.id !== ds.apaga); salva(); render(); } return; }
  if (ds.deltaf) { D.taf.registros = D.taf.registros.filter(x => x.id !== ds.deltaf); salva(); render(); return; }
  if (ds.act === "baixar") return baixar();
  if (ds.act === "nomedesafio") return comecaNome();
  if (ds.mapa && !play) { mapaPg = +ds.mapa; const f = ds.mapa; render(); (app.querySelector(`[data-mapa="${+f + (b.nextElementSibling ? -1 : 1)}"]:not(:disabled)`) || app.querySelector("[data-mapa]:not(:disabled)"))?.focus({ preventScroll: true }); return; }
  if (ds.dia !== undefined && !play) { if (!ds.dia) return; if (ds.dia === hoje()) mapaPg = null; diaSel = ds.dia === hoje() ? null : ds.dia; const sobe = ds.sobe; if (view === "desempenho" || view === "texugo") { view = hashAqui = "inicio"; history.replaceState(null, "", "#inicio"); } render(); const c = sobe && app.querySelector(".dia"); if (c) scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + scrollY - document.querySelector("header").offsetHeight - 10) }); return; }
  if (ds.obj) return cliqueObj(ds.obj);
  if (ds.feito) return marcaFeito(...ds.feito.split("|"));
  if (ds.modelo) return aplicaModelo(ds.modelo);
  if (ds.delrev) { if (confirm("Tirar " + ds.delrev + " da revisão espaçada?")) { D.estudos = D.estudos.filter(x => x.id !== ds.delrev); salva(); render(); } return; }
  if (ds.act === "mais-hora") { const c = document.getElementById("c_hs"), n = c.querySelectorAll("textarea").length + 1; if (n <= 8) { c.insertAdjacentHTML("beforeend", campoHora(n, "")); document.getElementById("c_h" + n).focus(); } b.hidden = n >= 8; return; }
  if (ds.act === "crono-zero") { D.crono = { modelo: "", dias: {}, feitos: {}, ...levaObj() }; salva(); editDia = null; if (view === "cronograma") render(); else location.hash = "#cronograma"; return; }
  if (ds.cedit) { editDia = ds.cedit; if (view !== "cronograma") location.hash = "#cronograma"; else render(); setTimeout(() => document.getElementById("fcard")?.scrollIntoView({ block: "start" }), 30); return; }
  if (ds.cdel) { if (confirm("Apagar o dia " + br(ds.cdel) + " do cronograma?")) { delete D.crono.dias[ds.cdel]; delete D.crono.feitos[ds.cdel]; if (editDia === ds.cdel) editDia = null; salva(); render(); } return; }
  if (ds.act === "crono-cancela") { editDia = null; return render(); }
  if (ds.act === "crono-apaga") { if (confirm("Apagar o seu cronograma inteiro e o que você marcou como feito?")) { D.crono = null; diaSel = null; editDia = null; salva(); render(); } return; }
  if (ds.act === "zerar") { if (confirm("Apagar todo o seu progresso deste aparelho? Baixe um backup antes, se quiser guardar.")) { D = vazio(); salva(); render(); } return; }
  if (!play) return;
  const i = play.i, it = play.items[i];
  if (ds.act === "sairlink") { play = null; if (b.getAttribute("href") === location.hash) { e.preventDefault(); rota(); } return; }
  if (ds.risc !== undefined) { const k = +ds.risc, r = play.risc[i]; const p = r.indexOf(k); p < 0 ? r.push(k) : r.splice(p, 1); salvaProgresso(); return telaQuestao(); }
  if (ds.alt !== undefined && !b.disabled) {
    const k = +ds.alt;
    if (!prova() && play.ans[i] === null && (motAntes(i) || {}).m === "pressa" && play.conf !== i + ":" + k) { play.conf = i + ":" + k; telaQuestao(); app.querySelector(`.opt[data-alt="${k}"]`)?.focus({ preventScroll: true }); return; }
    play.conf = null;
    play.ans[i] = prova() && play.ans[i] === k ? null : k;
    play.hint = false;
    if (corrigeNaHora() && k === it.c) SOM.toca("acerto");
    if (play.modo === "revisao" && it.erroId && !play.rv) marcaRev(it.erroId, k === it.c);
    salvaProgresso(); return telaQuestao();
  }
  if (ds.ir !== undefined) { play.i = +ds.ir; play.confirmar = false; salvaProgresso(); telaQuestao(); return scrollTo({ top: 0 }); }
  if (ds.act === "mostrar") { play.show[i] = true; return telaQuestao(); }
  if (ds.flash !== undefined) { const ok = ds.flash === "1"; (play.flashOk = play.flashOk || [])[i] = ok; play.ans[i] = ok ? -1 : -2; marcaRev(it.erroId, ok); return avanca(); }
  if (ds.act === "dica") { play.hint = !play.hint; return telaQuestao(); }
  if (ds.act === "chute") { play.chute[i] = !play.chute[i]; salvaProgresso(); return telaQuestao(); }
  if (ds.act === "ant") { play.i--; play.confirmar = false; salvaProgresso(); telaQuestao(); return scrollTo({ top: 0 }); }
  if (ds.act === "prox") return avanca();
  if (ds.act === "fim") { play.confirmar = true; telaQuestao(); return document.querySelector(".aviso")?.scrollIntoView({ block: "center" }); }
  if (ds.act === "volta") { play.confirmar = false; return telaQuestao(); }
  if (ds.act === "confirma") { finaliza(); return scrollTo({ top: 0 }); }
  if (ds.act === "refazer") { const its = play.items.filter((x, k) => !x.flash && (!play.ok[k] || play.chute[k])).map(x => ({ ...x })); abre({ ...sessaoAvulsa(play.titulo + (play.yFicha === undefined ? " (refazendo)" : ""), "refazer", its, play.qid), ...(play.yFicha === undefined ? {} : { yFicha: play.yFicha }) }); return; }
  if (ds.act === "sair") { const y = play.yFicha || 0; encerra(); render(); return scrollTo({ top: y }); }
});
function cliqueObj(x) {
  const [k, v] = x.split("|"), i = document.getElementById("obj_t"); if (!D.crono) return;
  if (k === "ex") { if (i) { i.value = v; i.focus({ preventScroll: true }); } return; }
  if (k === "salva") { const o = limpaObj(i && i.value); if (o) D.crono.objetivo = o; else delete D.crono.objetivo; salva(); }
  objEdit = k === "edita"; const y = scrollY; render(); scrollTo({ top: y }); (document.getElementById("obj_t") || app.querySelector("[data-obj]"))?.focus({ preventScroll: true });
}
/* Feito: no fim do dia, a comemoração. Sem prova pela frente, ela também sai quando uma matéria termina (porto) e leva o recado do texugo em 25%, 50% e 75% dos dias */
function marcaFeito(id, k) {
  const C = D.crono; if (!C) return;
  const pc = r => r && r.livre && r.n ? r.ok / r.n * 100 : 0, r0 = rioDe(), f = C.feitos[id] = C.feitos[id] || {};
  f[k] = !f[k]; if (!algumFeito(f)) delete C.feitos[id];
  const ps = partesDe(C.dias[id]), dia = f[k] && ps.length && ps.every(x => f[x]), r = rioDe(), ja = lista(C.marcos), m = f[k] ? [75, 50, 25].find(n => pc(r0) < n && pc(r) >= n && pc(r) < 100 && !ja.includes(n)) : 0;
  const p0 = r0 && r0.portos ? r0.portos.v.filter(o => o.feito).map(o => o.c) : [], porto = f[k] && r && r.portos && r.portos.v.find(o => o.feito && !p0.includes(o.c));
  if (m) C.marcos = [...new Set([...ja, ...[25, 50, 75].filter(n => n <= m)])];
  const sv = salva(); render(); const rec = m ? `${m}% do caminho` : "";
  if (porto) VISUAL.festa("Porto: " + porto.n, m ? rec + ". " + MARCOS[m] : dia ? "Teimoso até a posse" : "Matéria concluída", 3200);
  else if (m) VISUAL.festa(rec, MARCOS[m], 3200);
  else if (dia) VISUAL.festa("Dia fechado!", "Teimoso até a posse");
  else if (f[k] && sv) SOM.toca("carimbo");
}
function avanca() {
  if (play.rv) fechaRev(play.i);
  if (play.i + 1 < play.items.length) { play.i++; play.hint = false; salvaProgresso(); telaQuestao(); }
  else finaliza();
  scrollTo({ top: 0 });
}
app.addEventListener("keydown", e => { if (e.target.id === "obj_t" && (e.key === "Enter" || e.key === "Escape")) { e.preventDefault(); cliqueObj(e.key === "Enter" ? "salva" : "sai"); } });
app.addEventListener("input", e => {
  if (e.target.id === "mt_obj" && G) G.obj = e.target.value;
  if (e.target.id === "mt_h" && G && /^[1-8]$/.test(e.target.value.trim())) poeHoras(+e.target.value);
  if (e.target.id === "busca") { filtroErro = e.target.value; const pos = e.target.selectionStart; V.erros(); const n = document.getElementById("busca"); n.focus(); n.setSelectionRange(pos, pos); }
});
/* caixinhas do "Consigo explicar sem olhar?" e setinha das questões da ficha (ver fConsigo e fQuest) */
app.addEventListener("change", e => { const c = e.target.dataset?.ck, a = e.target.closest?.("[data-ficha]"); if (c === undefined || !a) return; const f = a.dataset.ficha, l = new Set((D.consigo || {})[f] || []); e.target.checked ? l.add(c) : l.delete(c); D.consigo = { ...(D.consigo || {}) }; if (l.size) D.consigo[f] = [...l]; else delete D.consigo[f]; salva(); });
app.addEventListener("toggle", e => { if (!e.target.matches?.("[data-qs]") || !e.target.isConnected) return; try { e.target.open ? localStorage.removeItem("central-estudos:questoes") : localStorage.setItem("central-estudos:questoes", "fecha"); } catch (x) { } }, true);
app.addEventListener("change", e => {
  if (e.target.id === "tipo") { filtroTipo = e.target.value; V.erros(); }
  if (e.target.id === "mt_ini" && G) { G.ini = e.target.value; const f = document.getElementById("mt_fim"); if (f) f.min = G.ini || hoje(); pinta("mt_avf", fimHTML()); }
  if (e.target.id === "mt_fim" && G) { G.fim = e.target.value; pinta("mt_avf", fimHTML()); }
  if (e.target.id === "mt_h" && G) { const x = e.target.value.trim(), n = limpaHoras(x); e.target.value = n; poeHoras(n, String(n) !== x); }
  if (e.target.dataset.mtmat && G) { G.mats[e.target.dataset.mtmat] = e.target.checked; G.erro = ""; V.montar(); }
  if (e.target.id === "fzmat") { fz.m = e.target.value; V.erros(); }
  if (e.target.id === "arq") restaurar(e.target.files[0]);
});
app.addEventListener("submit", e => {
  e.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  if (e.target.id === "ftaf") {
    const r = { id: uid(), data: v("t_data") }; let tem = false;
    for (const [k] of TESTES) { const x = v("t_" + k); if (x !== "") { r[k] = Math.max(0, Math.round(+x)); tem = true; } }
    if (!tem) return aviso("Preencha pelo menos um teste.");
    D.taf.registros.push(r); salva(); render(); aviso("Treino salvo.");
  }
  if (e.target.id === "frev") {
    const id = v("r_cod").toUpperCase(), data = v("r_data"); if (!id || !data) return;
    const ex = D.estudos.find(x => x.id === id);
    if (ex && !confirm(id + " já está na revisão. Recomeçar as revisões a partir de " + br(data) + "?")) return;
    const n = { id, titulo: v("r_tit") || nomeMat(id), data, r1: false, r2: false, r3: false };
    if (ex) Object.assign(ex, n, { corte: lista(ex.feitas).length }); else D.estudos.push(n);
    salva(); render(); aviso(id + " salvo. Primeira revisão em " + br(addD(data, 1)) + ".");
  }
  if (e.target.id === "fcrono") {
    const C = D.crono; if (!C) return;
    const data = v("c_data"); if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return aviso("Escolha a data.");
    const antigo = editDia && C.dias[editDia] ? editDia : null;
    if (data !== antigo && C.dias[data] && !confirm("Já existe um dia " + br(data) + " no cronograma. Substituir?")) return;
    const base_ = antigo ? C.dias[antigo] : {}, sem = v("c_sem");
    const d = { ...base_, data, tipo: v("c_tipo"), tema: v("c_tema"), nota: v("c_nota") };
    if (sem === "") delete d.semana; else d.semana = +sem;
    for (const k of ["tema", "nota"]) if (!d[k]) delete d[k];
    /* hora apagada no meio: as de baixo sobem, com os botões, os itens e o Feito delas */
    for (let n = 1; n <= 8; n++) for (const k of ["h", "i", "refs", "t"]) delete d[k + n];
    const f0 = antigo && C.feitos[antigo], f1 = {}; let m = 0;
    for (let n = 1; n <= 8; n++) { const el = document.getElementById("c_h" + n), x = el ? el.value.trim() : ""; if (!x) continue; m++; d["h" + m] = x; if (f0 && f0["h" + n]) f1["h" + m] = true;
      for (const k of ["i", "refs", "t"]) if (base_[k + n] !== undefined && (k === "refs" || x === base_["h" + n])) d[k + m] = base_[k + n]; }
    if (f0) { if (algumFeito(f1)) C.feitos[antigo] = f1; else delete C.feitos[antigo]; }
    if (antigo && antigo !== data) { delete C.dias[antigo]; if (C.feitos[antigo]) { C.feitos[data] = C.feitos[antigo]; delete C.feitos[antigo]; } }
    C.dias[data] = d; editDia = null; salva(); render(); aviso(antigo ? "Dia salvo." : "Dia " + br(data) + " adicionado.");
  }
  if (e.target.id === "fmetas") {
    for (const [k] of TESTES) { const x = +v("m_" + k); if (x > 0) D.taf.metas[k] = Math.round(x); }
    salva(); render(); aviso("Metas salvas.");
  }
});

/* ---------- backup ---------- */
function baixar() {
  const blob = new Blob([JSON.stringify({ app: "central-estudos", versao: 1, exportado: new Date().toISOString(), dados: D }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "backup-central-estudos-" + hoje() + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function restaurar(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result), d = o && o.app === "central-estudos" ? o.dados : null;
      if (!d) throw 0;
      const n = normaliza(d);
      if (!confirm(`Restaurar backup de ${br((o.exportado || "").slice(0, 10)) || "data desconhecida"}? Ele tem ${n.tentativas.length} tentativa(s) e ${n.erros.length} registro(s) no caderno e vai substituir o progresso atual.`)) return render();
      D = n; salva(); render(); aviso("Backup restaurado.");
    } catch (e) { aviso("Esse arquivo não é um backup do Ganbá."); render(); }
  };
  r.readAsText(f);
}

/* ---------- tema: fica no topo da engrenagem (js/extras.js), chave central-estudos:tema ---------- */

/* ---------- sons (js/som.js) ---------- */
const bsom = document.getElementById("bsom");
bsom.hidden = !SOM.tem; bsom.setAttribute("aria-pressed", SOM.ligado());
bsom.addEventListener("click", () => { const on = SOM.troca(); bsom.setAttribute("aria-pressed", on); aviso(on ? "Sons ligados." : "Sons desligados."); });

/* ---------- extras (31/12): tutorial, engrenagem, modo dourado, expansão de domínio, datas comemorativas; o código está em js/extras.js ---------- */
{const r0=render;render=function(){r0.apply(this,arguments);try{GX.depois()}catch(e){}}}
GX.init({pre:"central-estudos:",inicio:"inicio",backup:"backup",dicaBackup:"Seus dados ficam só neste aparelho. Baixe uma cópia de vez em quando para não perder nada.",dados:"aparelho",view:()=>view,app:()=>app,jogando:()=>!!play||view.startsWith("ficha-"),botao:()=>document.getElementById("bsom"),render:()=>render(),texugo:b=>evo(1,!!b),soberano:()=>SOBERANO(),soberanoOk:()=>resumo().sob.ok,abreTreino:(g,n)=>abrirSim(g,n),treinando:()=>!!(play&&play.sim)});
/* ---------- início ---------- */
/* ---------- títulos Aprovado e Empossado (31/12, aprovados por ele) ----------
   À parte dos níveis: qualquer pessoa ganha, em qualquer nível, quando passa num concurso. Dois degraus por concurso: Aprovado (dia do resultado) e Empossado (dia da posse).
   No site e na Central a própria pessoa marca (vale a palavra dela); no app com banco vai pedir o print da lista de aprovados ou do termo de posse.
   Onde aparece: um bloco em Conquistas, na aba Meu Texugo (#mt-aprov), antes de Medalhas e insígnias. Nada no topo da aba.
   A bandeira do rio: no dia da prova ela pisca ("Depois da prova, toque aqui"); depois da prova o rio fica parado com a canoa na bandeira até a pessoa responder
   (até 180 dias, ou até ela criar outro cronograma). Tocar abre a pergunta: Passei / Ainda não saiu o resultado (continua piscando) / Não passei desta vez (para).
   Dados (vão no backup e, no app, no banco): D.aprov = [{ id, c: concurso, cargo, ap: "AAAA-MM-DD", po: "AAAA-MM-DD" ou "", p: dia da prova do cronograma, se veio da bandeira }]
   e D.aprovResp = { "AAAA-MM-DD da prova": "espera" | "ok" | "nao" }. Cores em variáveis --tt-* (css). Sem verde: verde é da Sucuri. */
const TT = (() => {
  const TXK = (cara = "feliz") => TXP.cabeca + TXC[cara] + TXP.nariz + TXP.cora;
  const acai = (x, y, h, s = 1, c = "var(--tt-marg)") => { const t = y - h; return `<g fill="none" stroke="${c}" stroke-linecap="round"><path d="M${x} ${y}q${3 * s} ${-h / 2} 0 ${-h}" stroke-width="2.4"/>${[[-16, 6], [16, 6], [-13, -6], [13, -6], [-4, -12], [5, -12], [-18, 13], [18, 13]].map(([dx, dy]) => `<path d="M${x} ${t}q${dx * .5 * s} ${dy - 6} ${dx * s} ${dy + 2}" stroke-width="2.6"/>`).join("")}</g><g fill="${c}">${[[-4, 4], [3, 5], [0, 6]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${t + dy}" r="2"/>`).join("")}</g>`; };
  const casco = (x, y, w) => `<g transform="translate(${x} ${y}) scale(${w / 76})"><path d="M2 27.5c5 3.3 14 4.5 32 4.5s31-1.5 40-7c-2.5 10.5-12 16-24 16H22C11 41 4 36.5 2 27.5z" fill="#240F2D"/><path d="M2 27.5c5 3.3 14 4.5 32 4.5s31-1.5 40-7" fill="none" stroke="var(--tt-ouro)" stroke-width="1.8" stroke-linecap="round"/></g>`;
  const brilho = pts => pts.map(([x, y, r], i) => `<path class="ttb" style="--d:${-i * .45}s" d="M${x} ${y - r}Q${x + r * .2} ${y - r * .2} ${x + r} ${y}Q${x + r * .2} ${y + r * .2} ${x} ${y + r}Q${x - r * .2} ${y + r * .2} ${x - r} ${y}Q${x - r * .2} ${y - r * .2} ${x} ${y - r}z" fill="#FFF3C4"/>`).join("");
  /* texugo de terno roxo, crachá dourado no peito e o chapéu de palha erguido na mão (coordenadas do TXP: cabeça em 100,98) */
  const TERNO = () => `<g class="ttx">
    <path d="M80 226v58M120 226v58" stroke="#24102C" stroke-width="28" stroke-linecap="round"/>
    <path d="M62 292h32M106 292h32" stroke="#1B1A20" stroke-width="17" stroke-linecap="round"/><path d="M65 294v5M75 295v5M85 295v5M115 295v5M125 295v5M135 294v5" stroke="#E9DDC4" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M56 170Q38 196 44 226" fill="none" stroke="var(--tt-terno)" stroke-width="26" stroke-linecap="round"/><path d="M44 222l2 10" stroke="#F2F6FB" stroke-width="27" stroke-linecap="round"/><circle cx="46" cy="240" r="13" fill="#1B1A20"/><path d="M38 249v5M46 251v5M54 249v5" stroke="#E9DDC4" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M100 140c38 0 54 30 54 66 0 26-16 40-54 40s-54-14-54-40c0-36 16-66 54-66z" fill="var(--tt-terno)"/>
    <path d="M100 140c-14 0-26 4-34 12 8 4 18 30 34 56 16-26 26-52 34-56-8-8-20-12-34-12z" fill="#F2F6FB"/>
    <path d="M95 148h10l3 8-5 34-3 6-3-6-5-34z" fill="var(--tt-gravata)"/><path d="M95 148h10l-2 6h-6z" fill="#2A0F36"/><path d="M97 166l7-4M96 178l8-4" stroke="var(--tt-ouro)" stroke-width="2" stroke-linecap="round"/>
    <path d="M66 152c10 4 22 34 34 58-14-10-30-30-40-50z" fill="var(--tt-lapela)"/><path d="M134 152c-10 4-22 34-34 58 14-10 30-30 40-50z" fill="var(--tt-lapela)"/>
    <path d="M100 210v34" stroke="var(--tt-lapela)" stroke-width="2"/><circle cx="104" cy="220" r="3" fill="var(--tt-ouro)"/><circle cx="104" cy="234" r="3" fill="var(--tt-ouro)"/>
    <path d="M70 150q-2 30 12 54" fill="none" stroke="var(--tt-ouro)" stroke-width="2.6" stroke-linecap="round"/>
    <g transform="translate(66 196) rotate(-6)"><rect x="0" y="0" width="30" height="38" rx="5" fill="var(--tt-ouro)" stroke="var(--tt-ouro2)" stroke-width="2.2"/><rect x="10" y="-4" width="10" height="7" rx="2" fill="#E9DDC4" stroke="var(--tt-ouro2)" stroke-width="1.6"/><circle cx="15" cy="15" r="7.5" fill="var(--tt-roxo)"/><path d="M11.5 15l2.5 2.5 4.5-5" fill="none" stroke="var(--tt-ouro)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 28h16M9 33h12" stroke="var(--tt-roxo)" stroke-width="2.4" stroke-linecap="round"/></g>
    <path d="M144 166Q170 140 176 104" fill="none" stroke="var(--tt-terno)" stroke-width="26" stroke-linecap="round"/><path d="M176 108l2-10" stroke="#F2F6FB" stroke-width="27" stroke-linecap="round"/><circle cx="179" cy="88" r="13" fill="#1B1A20"/>
    <g transform="translate(186 60) rotate(14) scale(.8) translate(-100 -30)">${TXP.chapeu}</g>
    <path d="M170 82v-8M179 78v-9M188 82v-8" stroke="#E9DDC4" stroke-width="3.5" stroke-linecap="round"/>
    ${TXK("feliz")}</g>`;
  /* cenas 360x190: aprov = a canoa chega na outra margem ao amanhecer; posse = o texugo de terno no trapiche. sombra = ainda não ganhou */
  let q = 0;
  const cena = (k, sombra) => {
    const id = "tt" + k + (sombra ? "s" : "") + (++q), ap = k === "aprov", ceu = ap ? ["#2F1240", "#7A3A86", "#E58A5C", "#FFD27A"] : ["#3B1650", "#8A4A9A", "#F0A867", "#FFE3A3"];
    const sol = ap ? `<circle cx="300" cy="118" r="30" fill="url(#${id}g)"/><circle cx="300" cy="118" r="20" fill="#FFE7A6"/>` : `<g class="ttrai" style="transform-origin:176px 80px">${Array.from({ length: 14 }, (_, i) => `<path d="M176 80L${(176 + 260 * Math.cos(i / 14 * 6.283)).toFixed(1)} ${(80 + 260 * Math.sin(i / 14 * 6.283)).toFixed(1)}L${(176 + 260 * Math.cos((i + .45) / 14 * 6.283)).toFixed(1)} ${(80 + 260 * Math.sin((i + .45) / 14 * 6.283)).toFixed(1)}z" fill="#FFF1C2" opacity=".18"/>`).join("")}</g><circle cx="176" cy="80" r="74" fill="url(#${id}g)"/>`;
    const agua = `<rect x="0" y="122" width="360" height="68" fill="url(#${id}a)"/>${ap ? [[272, 128, 56], [282, 136, 40], [290, 144, 26], [278, 152, 18]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="2.6" rx="1.3" fill="#FFD977" opacity=".65"/>`).join("") : [[150, 160, 30], [196, 168, 22], [120, 174, 18]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="2.4" rx="1.2" fill="#FFE7A6" opacity=".4"/>`).join("")}`;
    const fr = ap ? `<path d="M0 124c18-5 40-6 62-2v4H0z" fill="#5B2A6A" opacity=".85"/>${acai(14, 124, 20, .7, "#5B2A6A")}${acai(36, 124, 16, .6, "#5B2A6A")}
      <path d="M232 128c22-9 58-13 92-10 14 1 26 4 36 6v10H226z" fill="var(--tt-marg)"/>${acai(300, 120, 44, 1.1)}${acai(326, 122, 36, .95)}${acai(346, 124, 50, 1.1)}${acai(276, 124, 30, .8)}
      <path d="M212 132h46M218 132v14M234 132v14M250 132v14" stroke="#8A5A34" stroke-width="3.2" stroke-linecap="round"/><path d="M212 129.5h46" stroke="#B5763F" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M252 129V84" stroke="#F2F6FB" stroke-width="2.6" stroke-linecap="round"/><path d="M253 85c9-4 14 3 24 0v18c-10 3-15-4-24 0z" fill="var(--tt-ouro)"/><path d="M259 94l3.5 3.5 7-7" fill="none" stroke="var(--tt-roxo)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="ttcan" transform="translate(118 88) scale(1.38)">${VISUAL.canoa.replace(' aria-hidden="true"', "")}</g>
      <path d="M118 158q20-6 40 0M196 152q12-4 24 0" fill="none" stroke="#C9A2DA" stroke-width="2" stroke-linecap="round" opacity=".6"/>
      ${sombra ? "" : brilho([[62, 48, 6], [104, 30, 4], [214, 40, 5], [336, 60, 4], [176, 62, 3.5]])}`
      : `<path d="M0 126c40-9 110-12 180-10s120 6 180 10v10H0z" fill="var(--tt-marg)"/>${acai(28, 124, 46, 1.1)}${acai(56, 124, 34, .9)}${acai(310, 124, 48, 1.1)}${acai(338, 126, 36, .9)}${acai(290, 126, 28, .7)}
      <path d="M96 158h190" stroke="#8A5A34" stroke-width="7" stroke-linecap="round"/><path d="M96 155h190" stroke="#C48A52" stroke-width="2.4" stroke-linecap="round"/><path d="M106 162v22M150 162v22M196 162v22M240 162v22M278 162v22" stroke="#6B3F22" stroke-width="4" stroke-linecap="round"/>
      ${casco(30, 146, 66)}<path d="M92 160q-14 6-26 2" fill="none" stroke="#C48A52" stroke-width="1.6"/>
      <g class="ttpe" transform="translate(128 12) scale(.48)">${TERNO()}</g>
      ${sombra ? "" : brilho([[90, 46, 6], [118, 22, 4], [282, 34, 6], [316, 82, 4], [70, 92, 3.5], [258, 96, 3.5]])}`;
    return `<svg class="ttcena ${k}${sombra ? " sombra" : ""}" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ceu[0]}"/><stop offset=".45" stop-color="${ceu[1]}"/><stop offset=".8" stop-color="${ceu[2]}"/><stop offset="1" stop-color="${ceu[3]}"/></linearGradient><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7B4790"/><stop offset="1" stop-color="#22102C"/></linearGradient><radialGradient id="${id}g"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#FFC94D" stop-opacity=".55"/><stop offset="1" stop-color="#FFC94D" stop-opacity="0"/></radialGradient></defs><rect width="360" height="126" fill="url(#${id}c)"/>${sol}${agua}${fr}</svg>`;
  };
  /* crachá: fita, presilha, faixa com o nome Ganbá, foto do texugo (de chapéu no Aprovado; de terno no Empossado), título e data. Sem data = ainda não ganhou */
  const ROSTO = { ap: () => texu({ cara: "feliz" }), po: () => `<svg class="txg" viewBox="14 -14 188 194" aria-hidden="true"><path d="M22 180C30 160 58 148 100 148s70 12 78 32z" fill="var(--tt-terno)"/><path d="M78 150l22 26 22-26z" fill="#F2F6FB"/><path d="M96 154h8l2 5-4 16-2 3-2-3-4-16z" fill="var(--tt-gravata)"/><path d="M70 152l30 28-38-12zM130 152l-30 28 38-12z" fill="var(--tt-lapela)"/><rect x="128" y="160" width="16" height="20" rx="3" fill="var(--tt-ouro)" stroke="var(--tt-ouro2)" stroke-width="2"/>${TXK("feliz")}</svg>` };
  const cracha = (x, k) => { const ap = k === "ap", d = ap ? x.ap : x.po, ok = !!d;
    return `<div class="tc2 ${ap ? "ap" : "po"}${ok ? " ok" : ""}"><i class="tcf" aria-hidden="true"></i><div class="tcb"><span class="tcclip" aria-hidden="true"></span><div class="tch">Ganbá<span>${ap ? "Aprovação" : "Posse"}</span></div><div class="tcp">${ROSTO[ap ? "ap" : "po"]()}</div><b>${ap ? "Aprovado" : "Empossado"}</b><span class="tcd">${ok ? br(d) : ap ? "No dia do resultado" : "No dia da posse"}</span></div></div>`; };
  return { cena, cracha, ROSTO };
})();
/* a prova do cronograma que ainda espera resposta: já passou (ou é hoje), até 180 dias, sem "ok" nem "nao" */
function ttPend() {
  const C = D.crono; if (!C) return null; const h = hoje(), r = D.aprovResp || {};
  const l = paradas(C).filter(p => !p.meta && p.d <= h && diasAte(p.d) >= -180 && r[p.d] !== "ok" && r[p.d] !== "nao" && !lista(D.aprov).some(x => x.p === p.d));
  const p = l.at(-1); if (!p) return null; const g = GRUPOS.find(x => provaDe(x).data === p.d);
  return { d: p.d, hoje: p.d === h, n: g ? g.nome || g.curto || p.n : p.n === "Prova" ? "" : p.n };
}
/* rio depois da prova: a canoa parada na bandeira até a pessoa responder (só quando o cronograma já acabou) */
function ttRioPos() { const p = ttPend(); if (!p || p.hoje) return ""; return VISUAL.cena(1, `<div class="conta ttconta"><b>Prova feita!</b></div>`, "<b>Chegou na bandeira</b>", "Prova " + br5(p.d), [], {}); }
/* a bandeira do rio: pisca enquanto espera resposta; dourada com o crachá depois do Passei */
function ttBandeira(rio) {
  const el = document.getElementById("rio"); if (!el) return; const p = ttPend();
  if (p && (p.hoje || !rio)) { el.classList.add("ttpisca"); el.insertAdjacentHTML("beforeend", `<button type="button" class="ttband" data-ttband="1" aria-label="${p.hoje ? "Depois da prova, toque na bandeira para contar como foi" : "Saiu o resultado? Toque na bandeira"}"><span class="ttha" aria-hidden="true"></span><span class="ttbal" aria-hidden="true">${p.hoje ? "Depois da prova, toque aqui" : "Saiu o resultado? Toque aqui"}</span></button>`); return; }
  const ok = rio && rio.hoje && lista(D.aprov).find(x => x.p === rio.p.d);
  if (ok) { el.classList.add("ttouro"); el.insertAdjacentHTML("beforeend", `<a class="ttband ok" href="#aprovacoes" aria-label="${ok.po ? "Empossado" : "Aprovado"}: ver em Conquistas"><span class="ttpil">${ok.po ? "Empossado" : "Aprovado"}</span></a>`); }
}
/* o bloco em Conquistas: faixa com a cena, título, e os crachás lado a lado por concurso */
function ttCard() {
  const L = lista(D.aprov), emp = L.filter(x => x.po), ap = L.filter(x => !x.po), k = emp.length ? "posse" : "aprov", vz = !L.length, p = ttPend();
  const fx = (t, s) => `<div class="ttfx">${TT.cena(k, vz)}</div><div class="ttfxt"><h2>${t}</h2><p>${s}</p></div>`;
  const per = p ? `<button type="button" class="btn ttbt" data-ttperg="1">${p.hoje ? "Contar como foi a prova" : "Saiu o resultado? Contar aqui"}</button>` : "";
  if (vz) return `<div class="card tt3 vazio" id="mt-aprov">${fx("Aprovado e Empossado", "Os títulos de quem passa")}<div class="tt3i"><p class="tt3d">No dia da prova, a bandeira do rio pisca e traz você até aqui.</p><div class="ttpar">${TT.cracha({}, "ap")}${TT.cracha({}, "po")}</div>${per || `<button type="button" class="ttlink" data-ttmarca="1">Já passei num concurso</button>`}</div></div>`;
  const um = x => `<li class="tt3c${x.po ? " emp" : ""}"><div class="ttnm"><strong>${esc(x.c)}</strong>${x.cargo ? `<span>${esc(x.cargo)}</span>` : ""}</div><div class="ttpar">${TT.cracha(x, "ap")}${TT.cracha(x, "po")}</div><div class="ttac">${x.po ? "" : `<button type="button" class="btn ttbt" data-ttposse="${esc(x.id)}">Marcar a posse</button>`}${botSh((x.po ? "empossado-" : "aprovado-") + x.id, x.po ? "Empossado" : "Aprovado")}</div></li>`;
  return `<div class="card tt3 ${emp.length ? "emp" : "apv"}" id="mt-aprov">${fx(emp.length ? "Empossado" : "Aprovado", emp.length ? "Desceu no trapiche. A teimosia venceu." : "A canoa chegou na outra margem.")}<div class="tt3i">${per}<ul class="ttl">${[...emp, ...ap].map(um).join("")}</ul><button type="button" class="ttlink" data-ttmarca="1">+ Marcar outra aprovação</button></div></div>`;
}
/* janelas: a pergunta da bandeira, marcar a aprovação e marcar a posse */
const TTINFO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.1"/></svg>`;
function ttDlg(cls, html) {
  let d = document.getElementById("ttdlg"); if (!d) { d = document.createElement("dialog"); d.id = "ttdlg"; d.setAttribute("aria-labelledby", "ttdt"); document.body.append(d); d.addEventListener("click", ttClique); d.addEventListener("change", e => { if (e.target.id === "ttc") document.getElementById("ttol").hidden = e.target.value !== "__outro"; }); }
  d.className = cls; d.innerHTML = `<div class="ttf">${html}</div>`; if (!d.open) d.showModal(); d.querySelector("h2")?.focus({ preventScroll: true });
}
function ttPergunta() {
  const p = ttPend(); if (!p) return ttMarca();
  ttDlg("ap pg", `<div class="ttfh ttfa"><span class="ttfc">${TT.cena("aprov")}</span><h2 id="ttdt" tabindex="-1">Chegou na bandeira!</h2><p>Como foi a prova${p.n ? " de " + esc(p.n) : ""}?</p></div><button type="button" class="btn ttok ttg" data-tta="passei">Passei</button><button type="button" class="btn ttg" data-tta="espera">Ainda não saiu o resultado</button><button type="button" class="ttlink ttno" data-tta="nao">Não passei desta vez</button><p class="ttnota">${TTINFO}"Ainda não saiu" deixa a bandeira piscando até você voltar aqui.</p>`);
}
function ttMarca(p) {
  const g0 = p && GRUPOS.find(x => provaDe(x).data === p.d), op = [...new Set([...(p && p.n ? [p.n] : []), ...GRUPOS.filter(g => g && g !== g0 && (g.nome || g.curto)).map(g => g.nome || g.curto)])].slice(0, 12);
  ttDlg("ap", `<div class="ttfh">${TT.cracha({ ap: hoje() }, "ap")}<h2 id="ttdt" tabindex="-1">Passei num concurso</h2><p>Parabéns! Marque o concurso e o dia do resultado.</p></div>
  <label><span>Concurso</span><select id="ttc">${op.map(n => `<option>${esc(n)}</option>`).join("")}<option value="__outro"${op.length ? "" : " selected"}>Outro concurso</option></select></label>
  <label id="ttol"${op.length ? " hidden" : ""}><span>Nome do concurso</span><input id="ttco" maxlength="120" placeholder="Ex.: Prefeitura de Belém"></label>
  <label><span>Cargo <small>opcional</small></span><input id="ttcg" maxlength="120" placeholder="Ex.: Guarda Municipal"></label>
  <label><span>Dia do resultado</span><input type="date" id="ttd" value="${hoje()}" max="${hoje()}"></label>
  <p class="ttnota">${TTINFO}No site, vale a sua palavra. No aplicativo, vai pedir o print da lista de aprovados.</p>
  <p class="msg" id="ttmsg" role="status"></p><div class="row"><button type="button" class="btn" data-tta="x">Cancelar</button><button type="button" class="btn ttok" data-tta="ok" data-ttp="${p ? p.d : ""}">Marcar Aprovado</button></div>`);
}
function ttPosse(id) {
  const x = lista(D.aprov).find(y => y.id === id); if (!x) return;
  ttDlg("po", `<div class="ttfh">${TT.cracha({ ...x, po: hoje() }, "po")}<h2 id="ttdt" tabindex="-1">Marcar a posse</h2><p>${esc(x.c)}</p></div>
  <label><span>Dia da posse</span><input type="date" id="ttd" value="${hoje()}" min="${x.ap}" max="${hoje()}"></label>
  <p class="ttnota">${TTINFO}No site, vale a sua palavra. No aplicativo, vai pedir o print do termo de posse.</p>
  <p class="msg" id="ttmsg" role="status"></p><div class="row"><button type="button" class="btn" data-tta="x">Cancelar</button><button type="button" class="btn ttok" data-tta="okpo" data-ttid="${esc(id)}">Marcar Empossado</button></div>`);
}
function ttFesta(t, sub, k) { try { VISUAL.festa(t, sub, 0, { a: `<span class="ttfe">${TT.cena(k)}</span>` }); } catch (e) {} }
function ttClique(e) {
  const b = e.target.closest("[data-tta]"), d = document.getElementById("ttdlg"); if (!b) { if (e.target === d) d.close(); return; }
  const a = b.dataset.tta, p = ttPend(), dt = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "", msg = t => { const m = document.getElementById("ttmsg"); if (m) m.textContent = t; };
  D.aprovResp = D.aprovResp || {}; D.aprov = lista(D.aprov);
  if (a === "x") return d.close();
  if (a === "passei") return ttMarca(p);
  if (a === "espera") { if (p) { D.aprovResp[p.d] = "espera"; salva(); } d.close(); aviso("Combinado. A bandeira fica piscando até você voltar."); return render(); }
  if (a === "nao") { if (p) { D.aprovResp[p.d] = "nao"; salva(); } d.close(); aviso("Faz parte da travessia. O texugo segue remando com você para a próxima."); return render(); }
  if (a === "ok") {
    const s = document.getElementById("ttc").value, c = (s === "__outro" ? document.getElementById("ttco").value : s).trim().slice(0, 120), ap = dt(document.getElementById("ttd").value);
    if (!c) return msg("Escreva o nome do concurso."); if (!ap) return msg("Escolha o dia do resultado.");
    const x = { id: "a" + Date.now().toString(36), c, cargo: document.getElementById("ttcg").value.trim().slice(0, 120), ap, po: "" }; if (b.dataset.ttp) { x.p = b.dataset.ttp; D.aprovResp[x.p] = "ok"; }
    D.aprov.push(x); salva(); d.close(); mtAlvo = "mt-aprov"; if (view === "texugo") render(); else location.hash = "#texugo"; ttFesta("Aprovado!", c, "aprov"); return;
  }
  if (a === "okpo") { const x = D.aprov.find(y => y.id === b.dataset.ttid), po = dt(document.getElementById("ttd").value); if (!x) return d.close(); if (!po) return msg("Escolha o dia da posse."); if (po < x.ap) return msg("A posse vem depois do resultado."); x.po = po; salva(); d.close(); render(); ttFesta("Empossado!", x.c, "posse"); }
}
document.addEventListener("click", e => {
  const t = e.target.closest?.("[data-ttband],[data-ttperg],[data-ttmarca],[data-ttposse]"); if (!t) return; e.preventDefault();
  if (t.dataset.ttband) { mtAlvo = "mt-aprov"; if (view === "texugo") render(); else location.hash = "#texugo"; setTimeout(ttPergunta, 60); return; }
  if (t.dataset.ttperg) return ttPergunta();
  if (t.dataset.ttmarca) return ttMarca(ttPend());
  if (t.dataset.ttposse) return ttPosse(t.dataset.ttposse);
});
/* imagem para status e stories (1080x1920): logotipo no topo, a cena, o crachá grande pendurado na fita, linhas de velocidade estilo mangá (desenho nosso), confete, dias estudados.
   Nada de nota nem nome da pessoa. O desenho vai em SVG (svgImg) e as letras no canvas, com as fontes do app. */
const TTCSSV = "svg{--tt-ouro:#FFC94D;--tt-ouro2:#E79A32;--tt-roxo:#4C215D;--tt-roxo2:#7A3796;--tt-terno:#5B2A70;--tt-lapela:#3A1748;--tt-gravata:#4C215D;--tt-marg:#271030}";
async function imagemTitulo(k) {
  const po = k.startsWith("empossado-"), x = lista(D.aprov).find(y => y.id === k.replace(/^\w+-/, "")); if (!x) throw Error("titulo");
  await Promise.all(["900 100px Poppins, sans-serif", "800 60px Poppins, sans-serif", "700 40px Poppins, sans-serif", "600 40px Inter, sans-serif"].map(f => document.fonts.load(f, "Ganbá 0123").catch(() => {})));
  const S = 3, cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const c = cv.getContext("2d"), de = diasEstudo().length, dias = x.po ? Math.round((parseD(x.po) - parseD(x.ap)) / 864e5) : 0;
  const lin = Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.283, r1 = 120 + (i % 3) * 14, r2 = 420, P = (r, d) => `${(180 + r * Math.cos(a + d)).toFixed(1)} ${(410 + r * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${P(r1, 0)}L${P(r2, .02)}L${P(r2, -.02)}z"/>`; }).join("");
  const conf = Array.from({ length: 26 }, (_, i) => { const x0 = i % 2 ? 6 + (i * 37) % 34 : 320 + (i * 29) % 34, y0 = 70 + (i * 89) % 470, r = 2 + i % 3; return i % 4 ? `<circle cx="${x0}" cy="${y0}" r="${r}" fill="${["#FFC94D", "#FFE38F", "#C98BFF"][i % 3]}"/>` : `<rect x="${x0}" y="${y0}" width="6" height="3" rx="1" fill="#FFC94D" transform="rotate(${i * 23} ${x0} ${y0})"/>`; }).join("");
  const fita = po ? "#E79A32" : "#7A3796", corpo = po ? `<linearGradient id="tb" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".45" stop-color="#FFC94D"/><stop offset="1" stop-color="#E79A32"/></linearGradient>` : `<linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF6FF"/><stop offset="1" stop-color="#EBDDF3"/></linearGradient>`;
  const foto = TT.ROSTO[po ? "po" : "ap"]().replace(/<svg [^>]*viewBox="([^"]*)"[^>]*>/, (m, v) => `<svg x="139" y="328" width="82" height="82" viewBox="${v}">`);
  const cena = TT.cena(po ? "posse" : "aprov").replace(/<svg [^>]*>/, `<svg x="20" y="96" width="320" height="164" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice">`);
  const svg = `<svg viewBox="0 0 360 640"><defs><radialGradient id="tf" cx=".5" cy=".62" r=".75"><stop offset="0" stop-color="#7A3796"/><stop offset=".55" stop-color="#3A1550"/><stop offset="1" stop-color="#1A0822"/></radialGradient>${corpo}<radialGradient id="tp" cx=".5" cy=".4"><stop offset="0" stop-color="${po ? "#FFF3C4" : "#C9A2DA"}"/><stop offset="1" stop-color="${po ? "#E79A32" : "#7A3796"}"/></radialGradient><clipPath id="tc"><rect x="20" y="96" width="320" height="164" rx="18"/></clipPath><clipPath id="tcb"><rect x="73" y="285" width="214" height="252" rx="18"/></clipPath></defs>
    <rect width="360" height="640" fill="url(#tf)"/><g fill="#FFF3C4" opacity=".09">${lin}</g>${conf}
    <rect x="18" y="94" width="324" height="168" rx="20" fill="#FFC94D" opacity=".35"/><g clip-path="url(#tc)">${cena}</g><rect x="20" y="96" width="320" height="164" rx="18" fill="none" stroke="#FFC94D" stroke-width="2"/>
    <path d="M155 258h14l11 30h-12zM191 258h14l-13 30h-12z" fill="${fita}"/>
    <g transform="rotate(-3 180 410)"><rect x="73" y="289" width="214" height="252" rx="18" fill="#0006"/><g clip-path="url(#tcb)"><rect x="73" y="285" width="214" height="252" fill="url(#tb)"/><rect x="73" y="285" width="214" height="36" fill="${po ? "#4C215D" : "url(#tbh)"}"/></g><defs><linearGradient id="tbh" x1="0" x2="1"><stop offset="0" stop-color="#4C215D"/><stop offset="1" stop-color="#7A3796"/></linearGradient></defs>
      <rect x="165" y="291" width="30" height="7" rx="3.5" fill="#FFFFFFB0"/><rect x="139" y="328" width="82" height="82" rx="16" fill="url(#tp)"/><clipPath id="tpc"><rect x="139" y="328" width="82" height="82" rx="16"/></clipPath><g clip-path="url(#tpc)">${foto}</g>
      <rect x="125" y="508" width="110" height="20" rx="10" fill="#4C215D"/></g></svg>`;
  c.drawImage(await svgImg(svg, IW, IH, TTCSSV), 0, 0, IW, IH);
  try { const lg = await svgImg(TTLOGO, 102 * S, 74 * S); c.drawImage(lg, (IW - 102 * S) / 2, 14 * S, 102 * S, 74 * S); } catch (e) {}
  const caber = (t, f, tam, max) => { for (; tam > 20; tam -= 2) { c.font = f.replace("#", tam); if (c.measureText(t).width <= max) break; } return tam; };
  c.save(); c.translate(180 * S, 410 * S); c.rotate(-3 * Math.PI / 180); c.translate(-180 * S, -410 * S); c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.font = "900 39px Poppins, sans-serif"; c.fillStyle = "#FFC94D"; c.textAlign = "left"; c.fillText("GANBÁ", 85 * S, 309 * S); c.textAlign = "right"; c.font = "700 33px Poppins, sans-serif"; c.fillText(po ? "POSSE" : "APROVAÇÃO", 275 * S, 309 * S); c.textAlign = "center";
  const tt = po ? "EMPOSSADO" : "APROVADO"; caber(tt, "900 #px Poppins, sans-serif", 75, 190 * S); c.fillStyle = "#4C215D"; c.fillText(tt, 180 * S, 446 * S);
  const nm = x.c; let tn = caber(nm, "800 #px Poppins, sans-serif", 44, 196 * S), y = 470 * S;
  if (tn < 34 && nm.includes(" ")) { const w = nm.split(" "), h = Math.ceil(w.length / 2), l1 = w.slice(0, h).join(" "), l2 = w.slice(h).join(" "); tn = Math.min(caber(l1, "800 #px Poppins, sans-serif", 42, 196 * S), caber(l2, "800 #px Poppins, sans-serif", 42, 196 * S)); c.font = `800 ${tn}px Poppins, sans-serif`; c.fillText(l1, 180 * S, 466 * S); c.fillText(l2, 180 * S, 466 * S + tn * 1.1); y = 466 * S + tn * 1.1; } else c.fillText(nm, 180 * S, y);
  if (x.cargo) { caber(x.cargo, "600 #px Inter, sans-serif", 36, 196 * S); c.globalAlpha = .85; c.fillText(x.cargo, 180 * S, Math.min(y + 50, 500 * S)); c.globalAlpha = 1; }
  c.font = "700 36px Poppins, sans-serif"; c.fillStyle = "#FFC94D"; c.fillText(br(po ? x.po : x.ap), 180 * S, 522.5 * S); c.restore();
  const chip = (cx, b, t) => { c.font = "900 45px Poppins, sans-serif"; const wb = c.measureText(b).width; c.font = "600 37px Inter, sans-serif"; const wt = c.measureText(t).width, w = wb + wt + (b ? 22 : 0) + 66, x0 = cx - w / 2; c.fillStyle = "#FFFFFF18"; c.strokeStyle = "#FFC94D55"; c.lineWidth = 3; c.beginPath(); c.roundRect(x0, 556 * S, w, 34 * S, 17 * S); c.fill(); c.stroke(); c.textAlign = "left"; c.font = "900 45px Poppins, sans-serif"; c.fillStyle = "#FFD977"; c.fillText(b, x0 + 33, 579 * S); c.font = "600 37px Inter, sans-serif"; c.fillStyle = "#F1E6F5"; c.fillText(t, x0 + 33 + wb + (b ? 22 : 0), 579 * S); };
  /* Empossado (01/01, ele: "Pôr no ar"): só os dias estudados, no centro. Aprovado como antes. */ if (po) chip(180 * S, String(de), de === 1 ? "dia estudado" : "dias estudados"); else { chip(98 * S, String(de), de === 1 ? "dia estudado" : "dias estudados"); chip(262 * S, "", "Agora, rumo à posse"); }
  c.textAlign = "center"; c.font = "800 39px Poppins, sans-serif"; c.fillStyle = "#E7DBEB"; c.letterSpacing = "6px"; c.fillText("TEIMOSO ATÉ A POSSE", IW / 2, 625 * S);
  return cv;
}

/* logotipo D (medalhão + Ganbá, kit logo-final de 31/12), para a imagem de compartilhar */
const TTLOGO=`<svg viewBox="-70 -60 918.47 667.9"><g transform="translate(389.235 175) scale(0.74153)"><circle r="236" fill="#E79A32"/><circle r="220" fill="#FFC94D"/><circle r="190" fill="#4C215D" stroke="none" stroke-width="0"/><g transform="translate(0 6) scale(2.05) translate(-100 -86)"><circle cx="40" cy="86" r="15" fill="#C7D0DB" stroke="#0F0E14" stroke-width="5"/><circle cx="160" cy="86" r="15" fill="#C7D0DB" stroke="#0F0E14" stroke-width="5"/>
<path d="M100 46c40 0 62 24 62 54 0 32-27 54-62 54s-62-22-62-54c0-30 22-54 62-54z" fill="#1B1A20" stroke="#0F0E14" stroke-width="5"/>
<path d="M40 94c2-30 27-48 60-48s58 18 60 48c-15-14-35-21-60-21s-45 7-60 21z" fill="#C7D0DB" stroke="#0F0E14" stroke-width="5" stroke-linejoin="round"/>
<ellipse cx="100" cy="126" rx="34" ry="23" fill="#4A4655" stroke="none" stroke-width="5"/>
<circle cx="72" cy="104" r="16" fill="#fff" stroke="none" stroke-width="5"/><circle cx="128" cy="104" r="16" fill="#fff" stroke="none" stroke-width="5"/>
<circle cx="74" cy="106" r="10" fill="#08070A"/><circle cx="126" cy="106" r="10" fill="#08070A"/><circle cx="78" cy="101" r="3.8" fill="#fff"/><circle cx="130" cy="101" r="3.8" fill="#fff"/>
<path d="M88 114c4-5 20-5 24 0 2 6-6 11-12 11s-14-5-12-11z" fill="#08070A"/>
<path d="M84 134c8 8 24 8 32 0" fill="none" stroke="#F1E6D2" stroke-width="6" stroke-linecap="round"/>
<path d="M18 60C50 50 84 8 100-4C116 8 150 50 182 60C150 70 50 70 18 60z" fill="#F6BE4B" stroke="#0F0E14" stroke-width="5" stroke-linejoin="round"/><path d="M100 0C97 20 95 40 95 58M100 0C108 20 118 38 128 56M100 0C90 18 80 36 72 56" fill="none" stroke="#D99A2E" stroke-width="3" stroke-linecap="round"/><path d="M60 36C86 46 114 46 140 36L150 48C118 60 82 60 50 48z" fill="#D9482B"/>
<path d="M50 46C38 40 24 42 12 48C24 54 38 54 48 50zM50 50C40 56 34 64 32 74C44 70 50 62 54 52z" fill="#D9482B" stroke="#0F0E14" stroke-width="3" stroke-linejoin="round"/></g></g><path d="M111.32000000000001 470.71999999999997Q108.33 465.89 102.81 463.245Q97.29 460.59999999999997 89.47 460.59999999999997Q74.75 460.59999999999997 66.7 470.145Q58.650000000000006 479.68999999999994 58.650000000000006 496.25Q58.650000000000006 515.3399999999999 67.62 524.77Q76.59 534.1999999999999 95.22 534.1999999999999Q112.93 534.1999999999999 123.74000000000001 519.9399999999999H83.03V483.83H166.06V534.89Q155.48000000000002 553.06 136.85000000000002 566.055Q118.22 579.05 89.7 579.05Q64.4 579.05 45.655 568.585Q26.91 558.12 16.905 539.26Q6.9 520.4 6.9 496.25Q6.9 472.09999999999997 16.905 453.24Q26.91 434.38 45.54 423.91499999999996Q64.17 413.44999999999993 89.24000000000001 413.44999999999993Q121.21000000000001 413.44999999999993 141.335 428.85999999999996Q161.46 444.27 165.14000000000001 470.71999999999997Z M225.15 446.56999999999994Q237.8 446.56999999999994 247.00000000000003 451.74499999999995Q256.20000000000005 456.91999999999996 261.03000000000003 465.89V448.17999999999995H311.86V577.9H261.03000000000003V560.1899999999999Q256.20000000000005 569.16 247.00000000000003 574.335Q237.8 579.51 225.15 579.51Q209.97000000000003 579.51 197.78000000000003 571.575Q185.59 563.64 178.575 548.575Q171.56 533.51 171.56 513.04Q171.56 492.57 178.575 477.505Q185.59 462.43999999999994 197.78000000000003 454.50499999999994Q209.97000000000003 446.56999999999994 225.15 446.56999999999994ZM242.17000000000002 491.18999999999994Q233.89000000000001 491.18999999999994 228.60000000000002 496.93999999999994Q223.31 502.68999999999994 223.31 513.04Q223.31 523.39 228.60000000000002 529.14Q233.89000000000001 534.89 242.17000000000002 534.89Q250.45000000000002 534.89 255.74 529.14Q261.03000000000003 523.39 261.03000000000003 513.04Q261.03000000000003 502.68999999999994 255.74 496.93999999999994Q250.45000000000002 491.18999999999994 242.17000000000002 491.18999999999994Z M467.09000000000003 502.68999999999994V577.9H416.26V509.13Q416.26 499.92999999999995 411.315 494.525Q406.37 489.12 398.09000000000003 489.12Q389.58000000000004 489.12 384.75 494.525Q379.92 499.92999999999995 379.92 509.13V577.9H328.86V448.17999999999995H379.92V467.96Q385.90000000000003 458.76 395.90500000000003 453.01Q405.91 447.26 419.71000000000004 447.26Q442.02000000000004 447.26 454.55500000000006 462.21Q467.09000000000003 477.15999999999997 467.09000000000003 502.68999999999994Z M569.88 446.56999999999994Q585.0600000000001 446.56999999999994 597.25 454.50499999999994Q609.44 462.43999999999994 616.455 477.505Q623.47 492.57 623.47 513.04Q623.47 533.51 616.455 548.575Q609.44 563.64 597.25 571.575Q585.0600000000001 579.51 569.88 579.51Q557.23 579.51 548.145 574.335Q539.0600000000001 569.16 534.23 560.1899999999999V577.9H483.17V407.69999999999993H534.23V465.89Q539.0600000000001 456.91999999999996 548.145 451.74499999999995Q557.23 446.56999999999994 569.88 446.56999999999994ZM552.86 491.18999999999994Q544.58 491.18999999999994 539.29 496.93999999999994Q534.0 502.68999999999994 534.0 513.04Q534.0 523.39 539.29 529.14Q544.58 534.89 552.86 534.89Q561.14 534.89 566.4300000000001 529.14Q571.72 523.39 571.72 513.04Q571.72 502.68999999999994 566.4300000000001 496.93999999999994Q561.14 491.18999999999994 552.86 491.18999999999994Z M680.2600000000001 446.56999999999994Q692.9100000000001 446.56999999999994 702.1100000000001 451.74499999999995Q711.3100000000001 456.91999999999996 716.1400000000001 465.89V448.17999999999995H766.97V577.9H716.1400000000001V560.1899999999999Q711.3100000000001 569.16 702.1100000000001 574.335Q692.9100000000001 579.51 680.2600000000001 579.51Q665.08 579.51 652.8900000000001 571.575Q640.7 563.64 633.6850000000001 548.575Q626.6700000000001 533.51 626.6700000000001 513.04Q626.6700000000001 492.57 633.6850000000001 477.505Q640.7 462.43999999999994 652.8900000000001 454.50499999999994Q665.08 446.56999999999994 680.2600000000001 446.56999999999994Z M697.2800000000001 491.18999999999994Q689.0 491.18999999999994 683.71 496.93999999999994Q678.4200000000001 502.68999999999994 678.4200000000001 513.04Q678.4200000000001 523.39 683.71 529.14Q689.0 534.89 697.2800000000001 534.89Q705.5600000000001 534.89 710.8500000000001 529.14Q716.1400000000001 523.39 716.1400000000001 513.04Q716.1400000000001 502.68999999999994 710.8500000000001 496.93999999999994Q705.5600000000001 491.18999999999994 697.2800000000001 491.18999999999994Z" fill="#F7F0FA"/><g transform="translate(714.07 405.16999999999996) rotate(-30) scale(0.7576) translate(-100 -64)"><path d="M15 60C50 50 84 8 100-4C116 8 150 50 185 60C150 72 50 72 15 60z" fill="#F6BE4B" stroke="#0F0E14" stroke-width="7" stroke-linejoin="round"/><path d="M60 36C86 46 114 46 140 36L150 48C118 60 82 60 50 48z" fill="#D9482B"/></g></svg>`;

/* ---------- abas no nível das outras (31/12, aprovado por ele: "Eu adorei assim"): Prazos, Caderno de erros, Sobre, Meu cronograma e Cronograma automático.
   Por cima das telas de antes: cada V.x original monta a tela e aqui ela ganha topo com ícone, cartões e cores. Igual no site e na Central. ---------- */
const MK = {
  cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  caneta:'<path d="M4 20l1-4.3L15.7 5 19 8.3 8.3 19zM13.5 7.2l3.3 3.3"/>',
  moeda:'<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.5-.9-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 2s1.1 1.7 2.6 2 2.6.8 2.6 2-1.1 2-2.6 2c-1.2 0-2.2-.5-2.7-1.4M12 6.5V8M12 16v1.5"/>',
  alvo:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.1"/>',
  visto:'<path d="M5 12.5l4.5 4.5L19 7.5"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
  tenis:'<path d="M3 16.5h18v2.5H3zM3 16.5c0-3 1-6 2-8l3 1.5c1.5 2 4 3 7 3.5 3 .5 6 1 6 3"/><path d="M9 11l1.2-1.6M11.5 12l1.1-1.7"/>',
  etiqueta:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  megafone:'<path d="M4 10v4h3l8 4V6l-8 4zM18 9.5a3.5 3.5 0 010 5M7 14l1.5 5h2.5l-1-5"/>',
  livro:'<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5M9 7.5h7"/>',
  erro:'<path d="M5 4h11l3 3v13H5z"/><path d="M9.5 10.5l5 5M14.5 10.5l-5 5"/>',
  fogo:'<path d="M12 21c-3.6 0-6-2.4-6-5.6 0-3 2.2-4.6 3.3-7.1.4 1.6 1.4 2.4 2.3 2.8C11.4 7.6 12.8 5 15.6 3c-.4 3 1 4.8 2.2 6.6 1 1.5 1.5 2.9 1.5 4.6C19.3 18 16.4 21 12 21z"/>',
  lista:'<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1"/>',
  pilha:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.1"/>',
  alvo2:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.1"/>',
  pessoa:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>',
  passos:'<path d="M6 4v16M6 4h10l-2 3.5 2 3.5H6"/>',
  cofre:'<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9v.1M7 19v2M17 19v2"/>',
  bandeira:'<path d="M6 21V4h12l-3 4.5 3 4.5H6"/>',
  relogio:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4.2l2.8 1.8M9.5 2.5h5"/>',
  pronto:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  zero:'<path d="M4 20l1-4.3L15.7 5 19 8.3 8.3 19z"/><path d="M14 20h6"/>',
  sino:'<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>'
};
const mkI = (k, cls = "") => `<span class="mki ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24">${MK[k] || MK.cal}</svg></span>`;
const MESN = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const tipoPrazo = t => /taf/i.test(t) ? ["tenis","TAF"] : /gabarito/i.test(t) ? ["visto","Gabarito"] : /pagamento/i.test(t) ? ["moeda","Pagamento"] : /isen/i.test(t) ? ["etiqueta","Isenção"] : /convoca/i.test(t) ? ["megafone","Convocação"] : /^prova/i.test(t) ? ["alvo","Prova"] : /inscri/i.test(t) ? ["caneta","Inscrição"] : ["cal","Data"];
const limpaT = t => String(t).replace(/\s*\((?:[^)]*)?até\)\s*$/i, "").replace(/\s*\(até\)/i, "");
const contaMini = n => `<span class="mkc ${n <= 7 ? "pe" : ""}"><b>${n === 0 ? "hoje" : n}</b>${n === 0 ? "" : n === 1 ? "dia" : "dias"}</span>`;
V.prazos = () => {
  const fut = prazosFuturos(), pas = PRZ.filter(p => p && p.data && diasAte(p.data) < 0).sort((a, b) => a.data < b.data ? 1 : -1);
  const px = fut[0], gN = id => { const g = id && grupoPor(id); return g ? nomeC(g) : ""; };
  const linha = p => { const [k, tn] = tipoPrazo(p.titulo), n = diasAte(p.data), d = parseD(p.data), g = p.grupo && grupoPor(p.grupo);
    return `<div class="mkp ${n <= 7 ? "pe" : ""}">${mkI(k, "t-" + k)}<div class="mkpt"><small class="mkpk">${tn}${g ? ` · <span class="mkg">${esc(gN(p.grupo))}</span>` : ""}</small><strong>${esc(limpaT(p.titulo).replace(/^(Prova|Inscrição na|Marituba|Receita Federal|ANPD):\s*/i, m => /^Prova/i.test(m) ? "" : m))}</strong><small class="muted">${DIAS3[d.getDay()]}, ${br(p.data).slice(0, 5)}</small></div>${contaMini(n)}</div>`; };
  const meses = []; for (const p of fut) { const k = p.data.slice(0, 7); let m = meses.find(x => x.k === k); if (!m) meses.push(m = { k, l: [] }); m.l.push(p); }
  app.innerHTML = `<div class="card mkcard"><div class="mqtop">${mkI("cal", "mkbig")}<div><h2>Prazos e provas</h2><p class="muted">${fut.length} datas pela frente${px ? ` · a próxima em ${diasAte(px.data)} dias` : ""}</p></div></div>
  ${px ? (() => { const [k, tn] = tipoPrazo(px.titulo), n = diasAte(px.data); return `<div class="mkhero ${n <= 7 ? "pe" : ""}"><div><small>${n <= 7 ? "Corre, que está perto" : "A próxima data"}</small><b>${esc(limpaT(px.titulo))}</b><span>${DIAS[parseD(px.data).getDay()]}, ${br(px.data)}</span></div><span class="cdw"><b>${n}</b>${n === 1 ? "dia" : "dias"}</span></div>`; })() : ""}
  <div class="mkleg"><span><i class="pe"></i>7 dias ou menos</span><span><i></i>mais longe</span></div>
  ${meses.map(m => { const [a, mm] = m.k.split("-"); return `<h3 class="mkmes">${MESN[+mm - 1]} <span>${a}</span></h3>${m.l.map(linha).join("")}`; }).join("") || `<p class="muted">Nenhum prazo pela frente.</p>`}</div>
  ${pas.length ? `<details class="card mkpas"><summary><b>Já passaram</b> <span class="pill qn">${pas.length}</span></summary>${pas.map(p => `<div class="mkp ps">${mkI(tipoPrazo(p.titulo)[0])}<div class="mkpt"><strong>${esc(limpaT(p.titulo))}</strong><small class="muted">${br(p.data)}</small></div></div>`).join("")}</details>` : ""}`;
};
/* Caderno de erros */
const oE = V.erros;
V.erros = () => {
  oE();
  const ab = D.erros.filter(ativo), nh = ab.filter(vencido).length, tot = D.erros.length, ch = D.erros.filter(e => /chute/.test(e.tipo || "")).length;
  const pf = app.querySelector("#pfazer");
  if (pf) {
    const h = pf.querySelector("h2");
    h.outerHTML = `<div class="mqtop">${mkI("erro", "mkbig mkred")}<div><h2>Caderno de erros</h2><p class="muted">Cada erro volta na hora certa até virar acerto</p></div></div>
    <div class="mkst"><div class="${nh ? "on" : ""}"><b>${nh}</b><small>para hoje</small></div><div><b>${ab.length}</b><small>em revisão</small></div><div><b>${tot - ab.length}</b><small>resolvidos</small></div><div><b>${ch}</b><small>no chute</small></div></div>
    <p class="mkh3">Fazer meus erros</p>`;
    const op = pf.querySelector(".op");
    op.classList.add("mkmodo"); op.classList.remove("op");
    const ic = { "q|hoje": ["fogo", "Vencem hoje"], "q|todos": ["pilha", "Tudo em revisão"], "q|mat": ["livro", "Escolha a matéria"] };
    op.querySelectorAll("button").forEach(b => { const x = ic[b.dataset.fz] || ["alvo", ""]; const t = b.textContent.replace(/\s*\(\d+\)/, ""), n = (b.textContent.match(/\((\d+)\)/) || [])[1];
      b.innerHTML = `<span class="mqi"><svg viewBox="0 0 24 24" aria-hidden="true">${MK[x[0]]}</svg></span>${n ? `<em class="mkn">${n}</em>` : ""}<span><b>${t}</b><small>${x[1]}</small></span>`; });
  }
  const card = [...app.querySelectorAll(".card")].find(c => c.querySelector("#lista"));
  if (card) {
    card.classList.add("mkcard");
    card.querySelector("h2").outerHTML = `<h2 class="mkh2">${mkI("lista", "p")}Todos os registros</h2>`;
    card.querySelectorAll("#lista>details.item").forEach(d => { d.classList.add("mkei"); const s = d.querySelector("summary"), cd = s.querySelector(".cod,code,b"); });
  }
};
/* Sobre */
const oS = V.sobre;
V.sobre = () => {
  oS();
  const ic = { "O que é": "info", "Objetivo": "alvo2", "Quem fez": "pessoa", "Como usar": "passos", "Seus dados": "cofre", "Achou um erro?": "bandeira" };
  app.querySelectorAll(".sobre .card h2").forEach(h => { const k = ic[h.textContent.trim()]; if (k) { h.classList.add("mkh2"); h.insertAdjacentHTML("afterbegin", mkI(k, "p")); } });
  const ol = [...app.querySelectorAll(".sobre ol")][0]; if (ol) ol.classList.add("mkol");
  const topo = app.querySelector(".sobre .card"); if (topo) { topo.classList.add("mksobtop"); topo.insertAdjacentHTML("beforeend", `<div class="mkchips"><span>${LISTA.length} quizzes</span><span>${FICHAS.length} fichas</span><span>feito no Pará</span></div>`); }
};
/* Cronograma automático: barra de 4 passos, concursos em cartões, matérias em fichinhas, dias dourados, texugo com relógio, dois cartões no fim */
const oM = V.montar;
V.montar = (gid) => {
  oM(gid);
  const m = app.querySelector(".card.monta"); if (!m || !G || G.plano) return;
  const gs = escolhidos(), ok = [gs.length > 0, !!G.ini, G.dias.size > 0, G.p > 0], nOk = ok.filter(Boolean).length;
  const rot = ["Concurso", "Datas", "Dias", "Horas"];
  m.querySelector("h2").outerHTML = `<div class="mqtop">${mkI("cal", "mkbig")}<div><h2>Cronograma automático</h2><p class="muted">4 passos e o Ganbá monta o plano</p></div></div>
  <div class="mkstep" style="--p:${(nOk / 4) * 100}%"><div class="mkstl"><u></u></div>${rot.map((r, i) => `<span class="${ok[i] ? "on" : ""}"><i>${ok[i] ? `<svg viewBox="0 0 24 24">${MK.visto.split("<rect")[0]}</svg>` : i + 1}</i>${r}</span>`).join("")}</div>`;
  m.querySelectorAll("h3>i").forEach((i, k) => i.parentElement.classList.add("mkh", ok[k] ? "on" : "x"));
  const esc1 = m.querySelector(".esc");
  if (esc1) { esc1.classList.add("mkgc"); esc1.querySelectorAll("button[data-mt^='g|']").forEach(b => { const g = gruposTodos().find(x => x.id === b.dataset.mt.slice(2)); if (!g) return; const c = provaDe(g), n = c.data ? diasAte(c.data) : null, q = fichasDe(g).length;
    b.innerHTML = `${gIco(g)}<span class="gt"><b>${esc(nomeC(g))}</b><small>${g.tipo === "comum" ? "sem prova · valem para todos" : c.data ? "prova " + br(c.data) : "sem data de prova"} · ${q} fichas</small></span>${n !== null && n >= 0 ? `<span class="cdw"><b>${n}</b>dias</span>` : ""}<span class="mkck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`; }); }
  const mm = m.querySelector("details.mm");
  if (mm) { mm.open = true; mm.classList.add("mkfi"); mm.querySelectorAll("label").forEach(l => { const inp = l.querySelector("input"); l.classList.toggle("on", inp.checked); l.classList.toggle("off", inp.disabled); const c = (inp.dataset.mtmat || "").toUpperCase(); l.insertAdjacentHTML("afterbegin", `<span class="mkfc">${esc(c)}</span>`); }); }
  const s7 = m.querySelector(".sem7"); if (s7) s7.classList.add("mkd7");
  const nh = m.querySelector(".nh");
  if (nh) nh.insertAdjacentHTML("beforebegin", `<div class="mkrel"><div class="mkrtx">${evo(mtNivel(resumo()).n, true)}<svg class="mkclk" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="18" fill="#FFF8E6" stroke="#E8B01E" stroke-width="4"/><circle cx="24" cy="25" r="2.4" fill="#4C215D"/><path d="M24 25V14" stroke="#4C215D" stroke-width="3" stroke-linecap="round" class="mkpt1"/><path d="M24 25l7 4" stroke="#7A3D8F" stroke-width="3" stroke-linecap="round"/><path d="M18 4h12M24 4v3" stroke="#E8B01E" stroke-width="4" stroke-linecap="round"/></svg></div><div><b>${G.p} ${G.p === 1 ? "hora" : "horas"} por dia</b><small>${SEM7.filter(d => G.dias.has(d)).map(d => DIAS3[d]).join(", ")}</small></div></div>`);
  /* fim: o "Prefere outro jeito?" (só para quem ainda não tem cronograma) vira cartões lado a lado, como Estudo e Prova nos Quizzes */
  const pj = [...app.querySelectorAll(".card")].find(c => c !== m && /Prefere outro jeito/.test(c.querySelector("h2")?.textContent || ""));
  if (pj) pj.outerHTML = `<div class="card mkcard"><h2 class="mkh2">${mkI("info", "p")}Prefere outro jeito?</h2><div class="mqmodo mk2">
  ${CRONOS.map(c => `<button type="button" data-modelo="${esc(c.id)}"><span class="mqi"><svg viewBox="0 0 24 24" aria-hidden="true">${MK.pronto}</svg></span><span><b>Plano pronto</b><small>${esc(c.titulo)}</small></span></button>`).join("")}
  <button type="button" data-act="crono-zero"><span class="mqi"><svg viewBox="0 0 24 24" aria-hidden="true">${MK.zero}</svg></span><span><b>Montar do zero</b><small>Você escreve cada dia do seu jeito</small></span></button></div></div>`;
};

/* Meu cronograma */
const oC = V.cronograma;
V.cronograma = () => {
  oC();
  const C = D.crono; if (!C) return;
  const c0 = app.querySelector(".card"), h2 = c0.querySelector("h2"), mu = c0.querySelector("p.muted");
  const t = (mu.textContent.match(/(\d+) de (\d+)/) || [0, 0, 1]), ok = +t[1], tot = +t[2], pc = Math.round(ok / tot * 100);
  const ds = Object.keys(C.dias).sort(), fim = ds[ds.length - 1], falta = diasAte(fim);
  h2.outerHTML = `<div class="mqtop">${mkI("cal", "mkbig")}<div><h2>Meu cronograma</h2><p class="muted">${br(ds[0]).slice(0, 5)} a ${br(fim).slice(0, 5)} · faltam ${falta} dias</p></div></div>`;
  mu.outerHTML = `<div class="mkprog"><div class="mkpb"><u style="width:${pc}%"></u></div><div class="mkpl"><b>${ok} de ${tot} horas feitas</b><span>${pc}%</span></div></div>`;
  c0.querySelectorAll(":scope>details.item").forEach(d => { d.classList.add("mkwk"); const s = d.querySelector("summary"), pill = s.querySelector(".pill"), m = (pill.textContent.match(/(\d+)\/(\d+)/) || [0, 0, 1]), a = +m[1], b = +m[2] || 1, st = s.querySelector("strong");
    const nome = st.textContent, tema = s.textContent.replace(nome, "").replace(pill.textContent, "").replace(/^:\s*/, "").trim();
    s.innerHTML = `<span class="mkring ${a >= b ? "ok" : ""}" style="--p:${a / b * 100}%">${a >= b ? `<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>` : `<b>${nome.replace(/\D/g, "")}</b>`}</span><span class="mkwt"><small>${esc(nome)} · ${a}/${b} h</small><b>${esc(tema)}</b></span><svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5"/></svg>`; });
  c0.querySelectorAll(".cdia").forEach(r => { const e = r.querySelector("[data-cedit]"), x = r.querySelector("[data-cdel]"); if (e) { e.innerHTML = `<svg viewBox="0 0 24 24">${MK.caneta}</svg>`; e.classList.add("mkib"); e.setAttribute("aria-label", "Editar"); } if (x) { x.innerHTML = `<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/></svg>`; x.classList.add("mkib", "mkdel"); }
    if (r.classList.contains("hj")) r.insertAdjacentHTML("afterbegin", `<span class="mkhj">Hoje</span>`); });
  const ic = { "Adicionar dia": "cal", "Recomeçar": "zero" };
  app.querySelectorAll(".card h2").forEach(h => { const k = ic[h.textContent.trim()]; if (k) { h.classList.add("mkh2"); h.insertAdjacentHTML("afterbegin", mkI(k, "p")); } });
};

/* "Ver como: tudo liberado" do painel do administrador (js/vercomo.js): destrava níveis, medalhas, títulos, Supremo e Soberano
   só na memória desta aba. O vercomo.js impede que isso grave no aparelho, e a conta fica desligada nesta aba. */
function vcLibera(){
  const em=new Date().toISOString(),h=hoje(),add=x=>{D.conquistas=D.conquistas.filter(y=>y.id!==x.id).concat(x)};
  for(const m of MED)add({id:m.id,em});
  for(const c of new Set(MAT.map(mid)))add({id:"nivel-"+c,n:5,em:{2:em,3:em,4:em,5:em}});
  for(const id of ["teimoso-supremo","teimoso-soberano","revanche-zerada"])add({id,em});
  if(!lista(D.aprov).length)D.aprov=[{id:"vercomo",c:"Concurso de exemplo",cargo:"",ap:h,po:h}];
  D.nomeOk=true;salva();
}
carregaConteudo().then(()=>{if(window.GANBA_VERCOMO==="livre")try{vcLibera()}catch(e){console.warn(e)}rota()});
})();
