/* Ganbá - monta o cronograma automático. Só faz conta: não mexe na tela nem no aparelho.
   PLANO.gera(cfg) devolve { erro } ou { dias, resumo }. Quem chama é a parte "montar cronograma" do app.js.
   cfg: inicio e prova.data em AAAA-MM-DD, dias (0 = domingo a 6 = sábado), partes (horas por dia, 1 a 8), limite, fichas, revs, falta, simulados.
   Cada parte vale cerca de 1 hora e vira h1, h2... h8 no dia; t1, t2... = quantas horas ela dura, só quando passa de uma (simulado).
   limite (opcional): último dia de matéria nova, antes da véspera da prova; dali até a prova é só revisão.
   A partir de 3 horas por dia, as revisões previstas ganham uma hora do dia em que vencem. Se isso fizer matéria ficar de fora, elas voltam a ser lembrete na nota do dia (resumo.revLembrete).
   prova: { data, nome, curto, meta }; meta: true = data-limite escolhida pela pessoa, sem prova. pula: Set de datas que não recebem estudo.
   Mais de um concurso: quem chama roda uma vez por prova, na ordem das datas, com os itens da anterior em feitos e as revisões que sobraram (resumo.revs).
   falta: [{ t, vezes }] = itens do edital sem ficha.
   ficha: { id, n, w (peso na prova), secoes: [{id, t, p}] que caem, quizzes: [{id, n, secs: {S1: 6}, desde}],
            mapas: [{cod, secs, desde}], leis: ["LS-036"], feitos: Set com "NC01-S1", "NC01-Q"..., marcada } */
(() => {
"use strict";
const CAP = 1800;        // palavras de ficha em uma parte (cerca de 1 hora)
const QMAX = 50;         // questões em uma parte
const CADA = 8;          // a cada 8 partes de matéria, uma de caderno de erros
const REC = 20;          // questões no recorte por seções
const MAXDIAS = 1200;
const CADASIM = 14;      // dias de estudo entre um simulado e outro, quando a matéria acaba bem antes da prova

const pad = n => String(n).padStart(2, "0");
const parse = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const soma = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const dow = s => parse(s).getDay();
const junta = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
const num = s => +String(s).replace(/\D/g, "") || 0;

/* "S1 a S3 e S6" */
function faixa(ids, todas) {
  const ix = ids.map(i => todas.indexOf(i)), out = [];
  for (let i = 0; i < ids.length;) { let j = i; while (j + 1 < ids.length && ix[j + 1] === ix[j] + 1 && num(ids[j + 1]) === num(ids[j]) + 1) j++;
    if (j - i >= 2) out.push(ids[i] + " a " + ids[j]); else for (let k = i; k <= j; k++) out.push(ids[k]); i = j + 1; }
  return junta(out);
}
/* divide as seções, na ordem, em blocos parecidos que cabem em uma parte */
function blocos(secs) {
  if (!secs.length) return [];
  const tot = secs.reduce((a, s) => a + s.p, 0), n = Math.max(1, Math.ceil(tot / CAP - 0.15));
  const parte = max => { const out = [[]]; let x = 0; for (const s of secs) { if (x && x + s.p > max) { out.push([]); x = 0; } out[out.length - 1].push(s); x += s.p; } return out; };
  let lo = Math.max(...secs.map(s => s.p)), hi = tot;
  while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (parte(m).length <= n) hi = m; else lo = m + 1; }
  return parte(lo);
}
/* o que falta estudar de uma ficha, em partes: leitura, lei seca e quiz logo depois da última seção que ele cobra */
function unidades(f) {
  const ids = f.secoes.map(s => s.id), feito = x => f.feitos.has(f.id + "-" + x), un = [], depois = {};
  const cob = q => Object.entries(q.secs).filter(([s]) => ids.includes(s)), tam = q => cob(q).reduce((a, [, n]) => a + n, 0);
  const inteiros = f.quizzes.filter(q => tam(q) && tam(q) >= q.n * 0.7);
  for (const q of inteiros) if (!f.feitos.has(q.id)) { const u = Math.max(...cob(q).map(([s]) => ids.indexOf(s))); (depois[u] = depois[u] || []).push(q); }
  const parcial = inteiros.length ? 0 : f.quizzes.reduce((a, q) => a + tam(q), 0);
  f.rec = parcial >= 5 ? { n: Math.min(REC, parcial), secs: ids } : null; f.inteiros = inteiros;
  const donas = new Set(f.mapas.flatMap(m => m.secs || []));
  const fimMapa = f.mapas.map(m => { const s = ids.filter(i => m.secs ? m.secs.includes(i) : !donas.has(i)); return { m, u: s.length ? s[s.length - 1] : null }; });
  f.mapasOk = fimMapa.filter(x => x.u).map(x => x.m);
  let seg = [], lei = f.leis.filter(l => !f.feitos.has(l));
  const fecha = () => { for (const b of blocos(seg)) un.push({ k: "ler", f, secs: b.map(s => s.id), t: b.map(s => s.t), mapas: fimMapa.filter(x => b.some(s => s.id === x.u && !s.meia)).map(x => x.m), itens: b.map(s => f.id + "-" + s.id + (s.meia ? "a" : "")), meia: b.length === 1 ? b[0].meia || b[0].resto : null }); seg = []; };
  f.secoes.forEach((s, i) => {
    if (!feito(s.id)) {
      if (s.p > CAP * 1.3) { const m = Math.ceil(s.p / 2); if (!feito(s.id + "a")) seg.push({ ...s, p: m, meia: "primeira metade" }); fecha(); seg.push({ ...s, p: m, resto: "segunda metade" }); fecha(); }
      else seg.push(s);
    }
    if (depois[i]) { fecha(); if (lei.length) { un.push({ k: "lei", f, leis: lei, itens: lei.slice() }); lei = []; }
      let g = []; const poe = () => { if (g.length) un.push({ k: "quiz", f, qs: g, desde: g.map(q => q.desde || "").sort().pop() || "", itens: g.map(q => q.id) }); g = []; };
      for (const q of depois[i]) { if (g.length && g.reduce((a, x) => a + x.n, 0) + q.n > QMAX) poe(); g.push(q); } poe(); }
  });
  fecha();
  if (lei.length) un.push({ k: "lei", f, leis: lei, itens: lei.slice() });
  if (f.rec && !f.feitos.has(f.id + "-REC")) un.push({ k: "rec", f, n: f.rec.n, itens: [f.id + "-REC"] });
  return un;
}
const nq = n => n + (n === 1 ? " questão" : " questões");
function texto(u, data) {
  const f = u.f, vale = m => !m.desde || m.desde <= data;
  if (u.k === "ler") { const mp = u.mapas.filter(vale).map(m => m.cod);
    return { h: `**${f.n}:** ficha ${f.id}, ${faixa(u.secs, f.secoes.map(s => s.id))}${u.meia ? ", " + u.meia : ""} (${u.t.join("; ")})${mp.length ? ` e ${mp.length > 1 ? "mapas" : "mapa"} ${junta(mp)}` : ""}` }; }
  if (u.k === "lei") return { h: `**${f.n}:** lei seca ${junta(u.leis)}, só os grifos` };
  if (u.k === "quiz") return { h: `**${f.n}:** ${u.qs.length > 1 ? "quizzes" : "quiz"} ${junta(u.qs.map(q => q.id))} (${nq(u.qs.reduce((a, q) => a + q.n, 0))})` };
  if (u.k === "rec") return { h: `**${f.n}:** ${nq(u.n)} só das seções que caem (${faixa(f.rec.secs, f.secoes.map(s => s.id))})`, refs: ["sec:" + f.id + ":" + f.rec.secs.join(",")] };
  if (u.k === "erros") return { h: "**Caderno de erros:** refazer as questões que você errou e reler as seções que mais aparecem" };
  if (u.k === "fora") return { h: `**Por fora:** ${u.t}. Ainda sem ficha aqui, use outro material` };
  if (u.k === "treino") { const q = f.inteiros.length ? f.inteiros[u.v % f.inteiros.length] : null;
    if (u.tipo === 0 && q) return { h: `**${f.n}:** refazer o quiz ${q.id} no modo prova` };
    if (u.tipo === 0 && f.rec) return { h: `**${f.n}:** mais ${nq(f.rec.n)} das seções que caem`, refs: ["sec:" + f.id + ":" + f.rec.secs.join(",")] };
    const mp = f.mapasOk.filter(vale).map(m => m.cod); return { h: `**${f.n}:** ${mp.length ? (mp.length > 1 ? "mapas " : "mapa ") + junta(mp) + " e " : ""}releitura das seções em que você mais errou (veja o Raio-x por seção, no Início)` }; }
  if (u.k === "mapas") { const l = u.fs.flatMap(x => x.mapasOk.filter(vale).map(m => m.cod)); return { h: `**Revisão geral:** ${l.length > 1 ? "mapas" : "mapa"} ${junta(l)}` }; }
  if (u.k === "sim") return { h: `**${u.t}:** ${u.x}`, refs: [u.ref] };
  if (u.k === "rev") { const l = [...new Set(u.rs.map(r => r.n))]; return { h: `**Revisão:** ${junta(l)}. Faça as questões em Revisões e releia o que errar`, refs: ["rev"] }; }
  if (u.k === "corr") return { h: "**Correção do simulado:** reler nas fichas as seções das questões que você errou. Elas já estão no caderno de erros" };
  return { h: "**Última revisão:** caderno de erros e os mapas que você acha mais difíceis. Nada de matéria nova" };
}
const reparte = (l, n) => { const out = []; for (let i = 0, a = 0; i < n; i++) { const b = Math.round((i + 1) * l.length / n); if (b > a) out.push(l.slice(a, b)); a = b; } return out; };

function gera(cfg) {
  const a = monta(cfg, false, 0); if (cfg.partes < 3 || a.erro || !a.resumo.nRev) return a;
  /* reserva a hora das revisões; o que ela ocupa sai da conta do que cabe, e a matéria vem antes */
  if (a.resumo.cabe) for (let r = 0, i = 0; i < 5; i++) { const b = monta(cfg, true, r), n = b.resumo.cont.rev; if (b.resumo.cabe && b.resumo.semLei === a.resumo.semLei) { if (n) b.resumo.semErros = false; return b; } if (n <= r) break; r = n; }
  a.resumo.revLembrete = true; return a;
}
function monta(cfg, comRev, R) {
  const { inicio, partes, prova } = cfg, dias = new Set(cfg.dias || []), fim = prova && prova.data, pula = cfg.pula || new Set();
  if (!dias.size) return { erro: "dias" };
  if (fim && inicio >= fim) return { erro: "prova" };
  const todas = cfg.fichas.map((f, i) => ({ ...f, i })); todas.forEach(f => { f.un = unidades(f); });
  const base = todas.filter(f => f.marcada && f.un.length).sort((a, b) => b.w - a.w || a.i - b.i);
  const sabidas = todas.filter(f => !f.marcada && f.sabida);
  if (!base.length && !(fim && sabidas.length)) return { erro: "vazio" };

  /* vagas: cada parte de cada dia livre, até a véspera da prova */
  const vagas = [], pega = i => vagas[i]; let cur = inicio, nd = 0, idx = 0;
  const mais = () => { while (nd < MAXDIAS) { if (fim && cur >= fim) return false; const d = cur; cur = soma(cur, 1); if (dias.has(dow(d)) && !pula.has(d)) { nd++; for (let k = 0; k < partes; k++) vagas.push({ d, k }); return true; } } return false; };
  if (fim) { while (mais()); if (!vagas.length) return { erro: "semdia" }; }
  const D = nd, finais = !fim || vagas.length < 2 ? 0 : D <= 2 ? 1 : Math.max(1, Math.min(7, Math.round(D * 0.12))) * partes;
  const S = fim ? vagas.length - finais : Infinity, M = fim && cfg.limite ? Math.min(S, vagas.filter(v => v.d <= cfg.limite).length) : S; // M: até onde vai a matéria nova

  const cada = partes > 2 ? 12 : CADA;
  /* cabe? primeiro tira o caderno semanal, depois a lei seca, por fim escolhe as fichas que mais pesam por parte de estudo */
  const conta = (fs, o) => { const n = fs.reduce((a, f) => a + f.un.filter(u => o.lei || u.k !== "lei").length, 0); return n + (o.err ? Math.floor(n / cada) : 0); };
  let op = [{ err: 1, lei: 1 }, { err: 0, lei: 1 }, { err: 0, lei: 0 }].find(o => conta(base, o) <= M - R), cabe = !!op, ent = base; const fora = [];
  for (const f of base) f.fila = f.un.filter(u => !op || op.lei || u.k !== "lei");
  if (!cabe) {
    op = { err: 0, lei: 0 }; for (const f of base) f.fila = f.un.filter(u => u.k !== "lei");
    let r = M; const ord = base.slice().sort((a, b) => b.w / b.fila.length - a.w / a.fila.length || a.i - b.i), sim = new Set(), sobra = [];
    for (const f of ord) if (f.fila.length <= r) { sim.add(f); r -= f.fila.length; } else sobra.push(f);
    for (const f of sobra) { if (r > 0) { fora.push({ f, un: f.fila.slice(r) }); f.fila = f.fila.slice(0, r); r = 0; sim.add(f); } else fora.push({ f, un: f.fila, tudo: true }); }
    ent = base.filter(f => sim.has(f));
  }
  const semLei = !op.lei && base.some(f => f.un.some(u => u.k === "lei"));

  /* monta a sequência: até 3 matérias ao mesmo tempo (2 com uma parte por dia), sem repetir a matéria no mesmo dia.
     Ficha em que só faltava a lei seca, quando a lei seca não coube, fica sem nada na fila: não entra na espera, mas segue nas revisões */
  const out = [], revs = (cfg.revs || []).slice(), K = partes > 4 ? 5 : partes > 2 ? 4 : partes > 1 ? 3 : 2, info = new Map(), cont = { ler: 0, quiz: 0, lei: 0, rec: 0, erros: 0, fora: 0, treino: 0, mapas: 0, sim: 0, corr: 0, ultima: 0, rev: 0 };
  let hojeT = { d: "", l: new Set() }, ativos = [], espera = ent.filter(f => f.fila.length), desdeErro = 0, houveQuiz = todas.some(f => [...f.feitos].some(x => /-(Q\d*|REC)$/.test(x))), vez = 0;
  const vaga = () => { while (idx >= vagas.length) if (!mais()) return null; return pega(idx); };
  const poe = u => { const v = vaga(); if (!v) return false; idx++; cont[u.k]++; out.push({ ...v, u }); if (partes > 2) { if (hojeT.d !== v.d) hojeT = { d: v.d, l: new Set() }; hojeT.l.add(texto(u, v.d).h); }
    if (u.f && ["ler", "lei", "quiz", "rec"].includes(u.k)) { const x = info.get(u.f) || { de: v.d }; x.ate = v.d; info.set(u.f, x);
      if ((u.k === "quiz" || u.k === "rec") && !x.rev && !u.f.jaRev) { x.rev = 1; [["R1", 1], ["R2", 7], ["R3", 30]].forEach(([r, n]) => revs.push({ n: u.f.n, r, d: soma(v.d, n) })); } }
    return true; };
  const proxima = () => {
    ativos = ativos.filter(a => a.fila.length); while (ativos.length < K && espera.length) { const f = espera.shift(); f.uso = -1; ativos.push(f); }
    const v = vaga(); if (!v) return null; const hojeF = new Set(out.filter(o => o.d === v.d).map(o => o.u.f));
    const pode = ativos.filter(f => !f.fila[0].desde || f.fila[0].desde <= v.d); if (!pode.length) return null;
    const c = (pode.some(f => !hojeF.has(f)) ? pode.filter(f => !hojeF.has(f)) : pode).sort((a, b) => a.uso - b.uso)[0];
    let e = c; if (partes > 2 && out.length > 1 && out.slice(-2).every(o => o.d === v.d && o.u.k === "ler")) e = pode.filter(f => f.fila[0].k !== "ler" && f !== out[out.length - 1].u.f).sort((a, b) => a.uso - b.uso)[0] || c;
    e.uso = ++vez; return e.fila.shift();
  };
  /* simulado: com 1 ou 2 horas por dia, toma o dia; em dia longo, as horas que ele costuma levar */
  const durSim = x => partes < 3 ? partes : Math.min(partes, Math.max(1, Math.ceil((x.min || 120) / 60)));
  const poeSim = x => { const h = durSim(x), d = vagas[idx].d; poe({ k: "sim", ...x, h }); for (let i = 1; i < h && idx < vagas.length && vagas[idx].d === d; i++) idx++; };
  let livre = 0; const jaHoje = u => { const v = partes > 2 && vaga(); return !!v && hojeT.d === v.d && hojeT.l.has(texto(u, v.d).h); };
  /* a hora das revisões: uma por dia, do meio do dia em diante, juntando as que já venceram */
  let revDia = ""; const temRev = v => comRev && v && revDia !== v.d && v.k >= partes >> 1 && idx < S && revs.some(r => r.d <= v.d);
  const poeRev = v => { revDia = v.d; const rs = revs.filter(r => r.d <= v.d); for (const r of rs) revs.splice(revs.indexOf(r), 1); nFeitas += rs.length; poe({ k: "rev", rs }); };
  let nFeitas = 0; const resta = () => ativos.some(f => f.fila.length) || espera.length;
  const nBase = ent.reduce((a, f) => a + f.fila.length, 0), nErr = op.err ? Math.floor(nBase / cada) : 0;
  const folga = fim ? M - nBase - nErr - R : 0, itF = cfg.falta || [], falta = [], nF = fim && cabe ? Math.min(folga, itF.reduce((a, x) => a + (x.vezes || 1), 0) * 3) : 0;
  for (let k = 1; itF.some(x => (x.vezes || 1) >= k); k++) falta.push(...itF.filter(x => (x.vezes || 1) >= k).map(x => x.t)); // o que pesa mais volta mais vezes na mesma rodada
  let usadas = 0, postas = 0, errs = 0; const tot = nBase + nErr + nF;
  while (resta() && (!fim || idx < M)) {
    const vr = comRev && vaga(); if (temRev(vr)) { poeRev(vr); continue; }
    postas++;
    if (nF && usadas < Math.floor(postas * nF / tot)) { let i = 0; while (i < falta.length && jaHoje({ k: "fora", t: falta[(usadas + i) % falta.length] })) i++; if (i < falta.length) { usadas += i; poe({ k: "fora", t: falta[usadas++ % falta.length] }); continue; } }
    if (op.err && desdeErro >= (comRev && vr && revDia === vr.d ? cada * 2 : cada) && houveQuiz && errs < (fim ? nErr : 1e9) && !jaHoje({ k: "erros" })) { poe({ k: "erros" }); errs++; desdeErro = 0; continue; }
    const u = proxima(); if (!u) { if (!vaga()) break; if (resta() && ativos.every(f => f.fila[0] && f.fila[0].desde)) { const alvo = ativos.map(f => f.fila[0].desde).sort()[0]; if (fim && alvo >= fim) break; const v = vaga(); if (v && v.d < alvo) { if (fim && !jaHoje({ k: "erros" })) poe({ k: "erros" }); else idx++; continue; } } break; }
    if (!poe(u)) break; desdeErro++; if (u.k === "quiz" || u.k === "rec") houveQuiz = true;
  }
  const naoCoube = new Set(); for (const f of [...ativos, ...espera]) if (f.fila.length) { fora.push({ f, un: f.fila, espera: true }); naoCoube.add(f); }
  const fimMateria = out.length ? out[out.length - 1].d : null;
  const vistas = [...ent, ...sabidas, ...(cfg.limite ? todas.filter(f => f.comecou && !ent.includes(f) && !sabidas.includes(f)) : [])], comTreino = vistas.filter(f => f.inteiros.length || f.rec || f.mapasOk.length).sort((a, b) => b.w - a.w || a.i - b.i);

  if (fim) {
    /* sobra de tempo: treino das matérias vistas e, em cada volta, os itens sem ficha; a cada 14 dias de estudo, um simulado. Depois do limite, nada de assunto novo.
       Em dia longo, a mesma tarefa não aparece duas vezes; se não houver mais o que variar, o resto do dia fica livre */
    const simS = partes > 1 && (cfg.simulados || []).find(x => /^sim:/.test(x.ref));
    let volta = 0, fila = [], desde = 0, nSim = 0, corrige = false, dSim = idx < vagas.length ? vagas[idx].d : "";
    const nDia = new Map(); for (const v of vagas) if (!nDia.has(v.d)) nDia.set(v.d, nDia.size);
    while (idx < S) {
      const v = vagas[idx]; if (temRev(v)) { poeRev(v); continue; }
      if (corrige) { corrige = false; poe({ k: "corr" }); continue; }
      if (simS && !v.k && nDia.get(v.d) - nDia.get(dSim) >= CADASIM && idx + partes <= S) { dSim = v.d; poeSim(simS); nSim++; corrige = true; continue; }
      if (!fila.length) { const t = comTreino.map(f => ({ k: "treino", f, tipo: volta % 2, v: volta >> 1 })), e = idx < M ? falta.map(x => ({ k: "fora", t: x })) : []; fila = [];
        const m = t.length + e.length; let a = 0, b = 0; for (let i = 0; i < m; i++) if (b < e.length && (a >= t.length || (b + 1) / e.length <= (a + 1) / t.length)) fila.push(e[b++]); else fila.push(t[a++]);
        volta++; if (!fila.length) fila = [{ k: "erros" }]; }
      if (idx >= M) { fila = fila.filter(u => u.k !== "fora"); if (!fila.length) continue; }
      if (desde >= cada && !jaHoje({ k: "erros" })) { poe({ k: "erros" }); desde = 0; continue; }
      const q = partes > 2 ? fila.findIndex(u => !jaHoje(u)) : 0;
      if (q < 0) { const outra = comTreino.map(f => ({ k: "treino", f, tipo: volta % 2, v: volta >> 1 })).concat({ k: "erros" }).find(u => !jaHoje(u)); if (outra) { poe(outra); desde = outra.k === "erros" ? 0 : desde + 1; } else { livre++; idx++; } continue; }
      poe(fila.splice(q, 1)[0]); desde++;
    }
    /* reta final */
    const sims = (cfg.simulados || []), nfd = finais / partes, ns = D > 2 && nfd >= 6 ? 2 : D > 2 && nfd >= 3 ? 1 : 0;
    const usa = sims.slice(0, ns), diaSim = new Set(usa.map((_, i) => i * 3)); let livres = finais - usa.reduce((a, x) => a + durSim(x), 0);
    const cauda = [], ult = finais ? [{ k: "ultima" }] : []; livres -= ult.length;
    for (let i = 0; i < usa.length && livres > 0; i++) { cauda.push({ k: "corr" }); livres--; }
    const cm = vistas.filter(f => f.mapasOk.length), nm = Math.min(Math.ceil(cm.length / 3), Math.max(0, livres)), meio = nm ? reparte(cm, nm).map(fs => ({ k: "mapas", fs })) : []; livres -= meio.length;
    for (let i = 0; livres > 0; livres--, i++) meio.push(i % 2 || !comTreino.length ? { k: "erros" } : { k: "treino", f: comTreino[(i >> 1) % comTreino.length], tipo: partes > 2 ? Math.floor((i >> 1) / comTreino.length) % 2 : 0, v: partes > 2 ? Math.floor((i >> 1) / comTreino.length) >> 1 : 0 });
    const corr = cauda.slice(), seq = [];
    for (let dia = 0, s = 0; dia < (finais ? Math.ceil(finais / partes) : 0) && idx < vagas.length; dia++) {
      const d0 = vagas[idx].d;
      if (diaSim.has(dia) && usa[s] && D > 2) { poeSim(usa[s++]); if (corr.length) seq.unshift(corr.shift()); if (partes < 3) continue; }
      while (idx < vagas.length && vagas[idx].d === d0) { if (vagas.length - idx === 1) { poe({ k: "ultima" }); continue; } if (seq.length) { poe(seq.shift()); continue; }
        const q = partes > 2 ? meio.findIndex(u => !jaHoje(u)) : 0, u = q < 0 ? null : meio.splice(q, 1)[0]; if (u) poe(u); else if (!jaHoje({ k: "erros" })) poe({ k: "erros" }); else { livre++; idx++; } }
    }
  } else {
    const cm = vistas.filter(f => f.mapasOk.length && info.has(f)); if (cm.length) for (const fs of reparte(cm, Math.ceil(cm.length / 4))) poe({ k: "mapas", fs });
    if (!jaHoje({ k: "erros" })) poe({ k: "erros" });
  }

  /* dias no formato do cronograma do app (h1/h2, refs, itens i1/i2 para saber o que já foi estudado) */
  const res = {}; revs.sort((a, b) => a.d < b.d ? -1 : 1); let nRev = 0;
  for (const o of out) {
    const x = res[o.d] = res[o.d] || { data: o.d, tipo: o.u.k === "sim" ? "simulado" : "estudo" }, n = [1, 2, 3, 4, 5, 6, 7, 8].find(i => !x["h" + i]), t = texto(o.u, o.d);
    x["h" + n] = t.h; if (t.refs) x["refs" + n] = t.refs; if (o.u.itens) x["i" + n] = o.u.itens; if (o.u.h > 1) x["t" + n] = o.u.h;
  }
  const ds = Object.keys(res).sort();
  for (const d of ds) { const v = []; while (revs.length && revs[0].d <= d) v.push(revs.shift()); if (v.length) { nRev += v.length; res[d].nota = (l => `**${l.length > 1 ? "Revisões previstas" : "Revisão prevista"}:** ${l.join(", ")}. ${l.length > 1 ? "Elas aparecem" : "Ela aparece"} em Revisões depois que você termina o quiz`)([...new Set(v.map(r => r.n))]); } }
  const sem = {}; for (const o of out) { const s = soma(o.d, -dow(o.d)), l = sem[s] = sem[s] || []; const n = o.u.f ? o.u.f.n : o.u.k === "fora" ? "por fora" : o.u.k === "sim" ? "simulado" : "revisão"; if (!l.includes(n)) l.push(n); }
  for (const d of ds) { const l = sem[soma(d, -dow(d))], m = l.filter(x => !["por fora", "revisão", "simulado"].includes(x)), y = m.length ? m : l; res[d].tema = y.length > 3 ? y.slice(0, 3).join(", ") + " e mais " + (y.length - 3) : y.join(", ").replace(/^./, c => c.toUpperCase()); }
  if (fim) res[fim] = { data: fim, tipo: "prova", tema: prova.meta ? "Data da sua meta" : "Dia da prova", h1: `**${prova.meta ? "Meta" : "Prova"}:** ${prova.nome}`, ...(prova.curto ? { curto: prova.curto } : {}), ...(prova.meta ? { meta: true } : {}) };
  const secs = un => [...new Set(un.filter(u => u.k === "ler").flatMap(u => u.secs))];
  return { dias: res, resumo: {
    inicio: ds[0], fim: fim || ds[ds.length - 1], nDias: ds.length, nPartes: out.length, nHoras: out.reduce((a, o) => a + (o.u.h || 1), 0), livre, cabe: cabe && !fora.length, semLei, semErros: !op.err && nBase >= cada && cabe, fimMateria, cont, nRev: nRev + nFeitas, revs, revDepois: revs.length ? revs[revs.length - 1].d : "", finais: finais ? new Set(vagas.slice(S).map(v => v.d)).size : 0, inicioFinal: finais ? vagas[S].d : "", folga: Math.max(0, folga - nF), ...(M < S ? { limite: cfg.limite, inicioRev: vagas[M].d, diasRev: new Set(vagas.slice(M).map(v => v.d)).size } : {}),
    ordem: [...info].map(([f, x]) => ({ id: f.id, n: f.n, de: x.de, ate: x.ate })),
    fora: fora.map(x => { const s = secs(x.un), q = x.un.some(u => u.k === "quiz" || u.k === "rec"); return { id: x.f.id, n: x.f.n, tudo: !!x.tudo, secs: s.length ? faixa(s, x.f.secoes.map(y => y.id)) : "", quiz: q, desde: x.espera ? (x.un[0].desde || "") : "" }; })
  } };
}
window.PLANO = { gera, faixa, unidades, soma };
})();
