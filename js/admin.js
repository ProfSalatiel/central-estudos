/* Painel do administrador do Ganbá (admin.html).
   Quem entra: só a conta que tem um documento em admins/{uid} no Firebase (o banco confere, não esta página).
   O que faz: números de uso (só o perfil das pessoas, nunca o progresso), "Ver como" (js/vercomo.js) e e-mails por modelo.
   Os e-mails não saem daqui: o painel põe o envio na fila (coleção envios) e o script do Gmail do Ganbá manda
   (ferramentas/apps-script). Só vai para quem ligou "Quero receber e-mails do Ganbá" na Conta. */
(() => {
  "use strict";
  const CFG = window.GANBA_FIREBASE || {};
  const app = document.getElementById("app");
  const SDK = new URL("vendor/firebase-ganba.js?v=1", document.currentScript ? document.currentScript.src : location.href).href;
  const SITE = "https://profsalatiel.github.io/central-estudos/";
  const COTA = 100;
  const xe = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dia = d => { const z = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };
  const hoje = () => dia(new Date());
  const diasAtras = n => { const d = new Date(); d.setDate(d.getDate() - n); return dia(d); };
  const quando = ts => { if (!ts) return ""; const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "") + ", " + String(d.getHours()).padStart(2, "0") + "h" + String(d.getMinutes()).padStart(2, "0"); };

  let F, auth, db, eu = null, pessoas = [], envios = [], grupos = [], aba = "geral", sel = { modelo: "boas", para: "todos", concurso: "" }, confirmando = null, campos = {};

  /* ---------- modelos de e-mail (o visual é o do modelo de boas-vindas aprovado em 31/12) ---------- */
  const MODELOS = {
    boas: { i: "👋", t: "Boas-vindas", d: "Para quem acabou de criar a conta",
      c: { assunto: "Bora remar até a posse, [nome]!", titulo: "Oi, [nome]! Bora remar até a posse?", texto: "Sua travessia começa hoje, e que bom ter você remando com a gente. A Central de Estudos 2027 junta fichas, quizzes e revisões num lugar só, e o seu texugo evolui a cada dia de estudo.", caixaTit: "SUA MISSÃO DE HOJE", caixa: "1. Escolha o seu concurso no Início.\n2. Leia a primeira ficha da matéria que mais pesa.\n3. Faça um quiz curto e veja o texugo subir de nível." } },
    material: { i: "📚", t: "Material novo", d: "Ficha ou quiz que entrou",
      c: { assunto: "Material novo no Ganbá", titulo: "Tem material novo no barco, [nome]!", texto: "Acabou de entrar material novo na Central de Estudos. Dá uma olhada e aproveita para fazer um quiz enquanto o assunto está fresco.", caixaTit: "O QUE ENTROU", caixa: "Escreva aqui o nome da ficha ou do quiz." } },
    prazo: { i: "⏰", t: "Prazo chegando", d: "Inscrição, pagamento ou prova",
      c: { assunto: "Fica de olho no prazo", titulo: "[nome], tem prazo chegando", texto: "Passando para lembrar de uma data importante. Não deixa para a última hora, combinado?", caixaTit: "A DATA", caixa: "Escreva aqui o concurso, o que vence e o dia." } },
    aviso: { i: "📣", t: "Aviso geral", d: "Texto livre, com o visual do Ganbá",
      c: { assunto: "Recado do Ganbá", titulo: "Oi, [nome]!", texto: "Escreva aqui o seu recado.", caixaTit: "", caixa: "" } }
  };
  const br = s => xe(s).replace(/\n/g, "<br>");
  function montaHtml(c) {
    const caixa = c.caixa && c.caixa.trim() ? `<tr><td style="padding:20px 32px 0 32px"><table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#4C215D" style="background:#4C215D;border:2px solid #F2C04E;border-radius:14px"><tr><td style="padding:16px 18px;font-size:14px;line-height:22px;color:#F7F0FA">${c.caixaTit && c.caixaTit.trim() ? `<div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#FFC94D;padding-bottom:6px">${xe(c.caixaTit)}</div>` : ""}${br(c.caixa)}</td></tr></table></td></tr>` : "";
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#24102C"><table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#24102C" bgcolor="#24102C"><tr><td align="center" style="padding:20px 10px">
<table width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#3A1747" style="max-width:600px;width:100%;background:#3A1747;border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#F7F0FA">
<tr><td style="padding:0"><img src="${SITE}email/topo-email-animado.gif" width="600" alt="Ganbá - Remando até a posse" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>
<tr><td style="padding:28px 32px 6px 32px;font-size:22px;font-weight:bold;color:#FFC94D">${xe(c.titulo)}</td></tr>
<tr><td style="padding:6px 32px 0 32px;font-size:15px;line-height:23px;color:#F1E6F7">${br(c.texto)}</td></tr>
${caixa}
<tr><td align="center" style="padding:24px 32px 6px 32px"><a href="${SITE}" style="text-decoration:none"><img src="${SITE}email/btn-abrir-central-de-estudos.png" width="300" height="60" alt="Abrir a Central de Estudos" style="border:0;display:block"></a></td></tr>
<tr><td align="center" style="padding:6px 32px 24px 32px;font-size:13px;color:#D9B8F0">Ficou alguma dúvida? É só responder este e-mail.</td></tr>
<tr><td style="padding:0 32px 22px 32px;font-size:15px;line-height:22px;color:#F1E6F7">Bora remar junto,<br><b style="color:#FFC94D">Time Ganbá</b></td></tr>
<tr><td style="padding:0"><img src="${SITE}email/faixa-marajoara.png" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>
<tr><td align="center" bgcolor="#24102C" style="background:#24102C;padding:16px 24px 20px 24px;font-size:12px;line-height:18px;color:#E9D6F5">
<a href="${SITE}" style="color:#FFC94D;font-weight:bold;text-decoration:none">Central de Estudos</a> &nbsp;·&nbsp; <a href="mailto:time.ganba@gmail.com" style="color:#FFC94D;font-weight:bold;text-decoration:none">Fale com a gente</a><br>
Ganbá · Remando até a posse<br><span style="color:#B89BC6">Você recebe este e-mail porque ligou "Quero receber e-mails do Ganbá" na sua conta.</span><br><a href="[sair]" style="color:#D9B8F0">Não quero mais receber</a></td></tr>
</table></td></tr></table></body></html>`;
  }

  /* ---------- quem recebe ---------- */
  const aceitam = () => pessoas.filter(p => p.aceitaEmail === true && p.email);
  const doConcurso = (l, g) => l.filter(p => Array.isArray(p.concursos) && p.concursos.includes(g));
  const destino = () => sel.para === "concurso" ? doConcurso(aceitam(), sel.concurso) : aceitam();
  const nomeG = id => { const g = grupos.find(x => x.id === id); return g ? (g.curto || g.nome || id) : id; };
  const enviadosHoje = () => envios.filter(e => e.para !== "teste" && (e.estado === "enviado" || e.estado === "enviando") && e.enviadoEm && dia(e.enviadoEm.toDate ? e.enviadoEm.toDate() : new Date(e.enviadoEm)) === hoje()).reduce((n, e) => n + (e.feitos || 0), 0);

  /* ---------- telas ---------- */
  function aviso(tit, txt, botao) { app.innerHTML = `<div class="card adaviso"><img src="img/icone.svg?v=72" class="adtx" alt=""><h2>${xe(tit)}</h2><p>${xe(txt)}</p>${botao || ""}</div>`; }
  function nav() {
    document.querySelectorAll(".adnav a[data-aba]").forEach(a => a.setAttribute("aria-current", a.dataset.aba === aba ? "page" : "false"));
  }
  function tela() {
    nav();
    if (aba === "emails") return telaEmails();
    if (aba === "envios") return telaEnvios();
    return telaGeral();
  }
  function telaGeral() {
    const tot = pessoas.length, h = hoje(), sete = diasAtras(6);
    const hj = pessoas.filter(p => p.ultimoDia === h).length, sem = pessoas.filter(p => p.ultimoDia && p.ultimoDia >= sete).length;
    const cont = {}; for (const p of pessoas) for (const g of (Array.isArray(p.concursos) ? p.concursos : [])) cont[g] = (cont[g] || 0) + 1;
    const lis = Object.entries(cont).sort((a, b) => b[1] - a[1]), max = lis.length ? lis[0][1] : 1, top = lis.slice(0, 6), resto = lis.slice(6).reduce((n, x) => n + x[1], 0);
    const vc = (() => { try { return sessionStorage.getItem("ganba-adm:vercomo") || "meu"; } catch (e) { return "meu"; } })();
    const fig = (src, t, lk) => `<figure class="${lk ? "lk" : ""}"><img src="${src}" alt=""><figcaption>${t}</figcaption></figure>`;
    const lk3 = vc === "livre" ? false : true, lk12 = vc === "bloq";
    app.innerHTML = `<div class="adh"><h2 class="adk">Visão geral</h2><span class="adx">Atualizado agora, ${xe(quando(new Date()))}</span></div>
    <div class="adn"><div class="adc"><b>${tot}</b><span>${tot === 1 ? "pessoa com conta" : "pessoas com conta"}</span></div><div class="adc ouro"><b>${hj}</b><span>estudaram hoje</span></div><div class="adc"><b>${sem}</b><span>nos últimos 7 dias</span></div></div>
    <div class="card"><h3 class="adt">Por concurso</h3>${top.length ? top.map(([g, n]) => `<div class="adb"><span>${xe(nomeG(g))}</span><i style="--p:${Math.round(n / max * 100)}%"></i><b>${n}</b></div>`).join("") + (resto ? `<div class="adb"><span>Outros</span><i style="--p:${Math.round(resto / max * 100)}%"></i><b>${resto}</b></div>` : "") : `<p class="adm">Ainda ninguém montou o cronograma com um concurso.</p>`}<p class="adm">Vem do cronograma de cada pessoa. Uma pessoa pode estudar para mais de um concurso.</p></div>
    <div class="card adrow"><div><h3 class="adt">Aceitam e-mails do Ganbá</h3><p class="adm">Só quem ligou "Quero receber e-mails do Ganbá" na Conta entra nos envios.</p></div><div class="adbig">${aceitam().length}<small>de ${tot}</small></div></div>
    <div class="card"><h3 class="adt">Ver como</h3><p class="adm">Muda só o que você vê, nesta aba. Seu progresso de verdade continua guardado do jeito que está.</p>
      <div class="adseg" role="group" aria-label="Ver como"><button type="button" data-vc="livre" aria-pressed="${vc === "livre"}">Tudo liberado</button><button type="button" data-vc="meu" aria-pressed="${vc === "meu"}">Meu progresso</button><button type="button" data-vc="bloq" aria-pressed="${vc === "bloq"}">Tudo bloqueado</button></div>
      <div class="adprev">${fig("img/icone.svg?v=72", "Clássico", lk12)}${fig("img/icone-f2.svg?v=72", "Nível 2", lk12)}${fig("img/icone-f3.svg?v=72", "Nível 3", lk3)}${fig("img/icone-f4.svg?v=72", "Soberano", lk3)}</div>
      <p class="adm">Vale para níveis, skins, medalhas, títulos e conquistas. Nada que você fizer nesse modo conta como estudo, e a conta fica desligada nessa aba.</p>
      <p class="adm">Enquanto estiver em "Tudo liberado" ou "Tudo bloqueado", todas as abas do site mostram esta faixa no topo:</p>
      <div class="adfaixa"><span><b>Tudo liberado</b><br><small>Modo administrador</small></span><span class="b">Voltar</span></div>
      <button type="button" class="adgo" data-abrir="1">Abrir o site assim</button></div>`;
    app.querySelectorAll("[data-vc]").forEach(b => b.onclick = () => { try { if (b.dataset.vc === "meu") sessionStorage.removeItem("ganba-adm:vercomo"); else sessionStorage.setItem("ganba-adm:vercomo", b.dataset.vc); } catch (e) { } telaGeral(); });
    app.querySelector("[data-abrir]").onclick = () => { location.href = "./#inicio"; };
  }
  function lerCampos() { app.querySelectorAll("[data-c]").forEach(i => campos[i.dataset.c] = i.value); }
  function telaEmails() {
    if (confirmando) return telaConfirma();
    const m = MODELOS[sel.modelo]; if (!Object.keys(campos).length) campos = { ...m.c };
    const gs = [...new Set(pessoas.flatMap(p => Array.isArray(p.concursos) ? p.concursos : []))].sort((a, b) => nomeG(a).localeCompare(nomeG(b)));
    if (sel.para === "concurso" && !sel.concurso) sel.concurso = gs[0] || "";
    const d = destino(), fora = sel.para === "concurso" ? doConcurso(pessoas, sel.concurso).length - d.length : pessoas.length - d.length;
    const usado = enviadosHoje();
    app.innerHTML = `<div class="adh"><h2 class="adk">E-mails</h2><span class="adx">Hoje: ${usado} de ${COTA} envios (o limite do Gmail do Ganbá)</span></div>
    <div class="card"><h3 class="adt">1. Escolha o modelo</h3><div class="admod" role="group" aria-label="Modelo">${Object.entries(MODELOS).map(([k, x]) => `<button type="button" data-mod="${k}" aria-pressed="${sel.modelo === k}"><em aria-hidden="true">${x.i}</em><b>${x.t}</b><span>${x.d}</span></button>`).join("")}</div></div>
    <div class="card adf"><h3 class="adt">2. Texto</h3><p class="adm">[nome] vira o primeiro nome de cada pessoa.</p>
      <label for="c_assunto">Assunto</label><input id="c_assunto" data-c="assunto" maxlength="150" value="${xe(campos.assunto)}">
      <label for="c_titulo">Título</label><input id="c_titulo" data-c="titulo" maxlength="120" value="${xe(campos.titulo)}">
      <label for="c_texto">Texto</label><textarea id="c_texto" data-c="texto" maxlength="3000">${xe(campos.texto)}</textarea>
      <label for="c_caixaTit">Título da caixa dourada (pode ficar vazio)</label><input id="c_caixaTit" data-c="caixaTit" maxlength="60" value="${xe(campos.caixaTit)}">
      <label for="c_caixa">Caixa dourada (pode ficar vazia)</label><textarea id="c_caixa" data-c="caixa" maxlength="2000">${xe(campos.caixa)}</textarea></div>
    <div class="card"><h3 class="adt">3. Para quem</h3><div class="adseg" role="group" aria-label="Para quem"><button type="button" data-para="todos" aria-pressed="${sel.para === "todos"}">Todo mundo</button><button type="button" data-para="concurso" aria-pressed="${sel.para === "concurso"}">Por concurso</button></div>
      ${sel.para === "concurso" ? (gs.length ? `<select class="adsel" id="c_conc" aria-label="Concurso">${gs.map(g => `<option value="${xe(g)}"${g === sel.concurso ? " selected" : ""}>${xe(nomeG(g))}</option>`).join("")}</select>` : `<p class="adm">Ainda ninguém escolheu concurso no cronograma.</p>`) : ""}
      <p class="adconta"><b>${d.length} ${d.length === 1 ? "pessoa" : "pessoas"}</b> ${d.length === 1 ? "vai" : "vão"} receber.${fora > 0 ? ` Outras ${fora} não ligaram os e-mails.` : ""}</p></div>
    <div class="card"><h3 class="adt">4. Prévia</h3><div class="admail"><iframe id="prev" title="Prévia do e-mail" sandbox></iframe></div><p class="adm">Todo e-mail sai com o link "Não quero mais receber".</p></div>
    <div class="adbts"><button type="button" class="adsec" id="bteste">Mandar teste para mim</button><button type="button" class="adpri" id="brev"${d.length ? "" : " disabled"}>Revisar e mandar</button></div><p class="admsg" id="msg" role="status"></p>`;
    const prev = () => { lerCampos(); const p1 = (eu.displayName || "").split(" ")[0] || "Salatiel"; app.querySelector("#prev").srcdoc = montaHtml(campos).replaceAll("[nome]", xe(p1)).replace("[sair]", "#"); };
    prev();
    app.querySelectorAll("[data-c]").forEach(i => i.oninput = prev);
    app.querySelectorAll("[data-mod]").forEach(b => b.onclick = () => { sel.modelo = b.dataset.mod; campos = { ...MODELOS[sel.modelo].c }; telaEmails(); });
    app.querySelectorAll("[data-para]").forEach(b => b.onclick = () => { lerCampos(); sel.para = b.dataset.para; telaEmails(); });
    const cc = app.querySelector("#c_conc"); if (cc) cc.onchange = () => { lerCampos(); sel.concurso = cc.value; telaEmails(); };
    app.querySelector("#bteste").onclick = async ev => { lerCampos(); ev.target.disabled = true; try { await fila("teste", 1); msg("Teste na fila. Chega no seu e-mail em até uns 10 minutos."); } catch (e) { msg(erroTxt(e)); } ev.target.disabled = false; };
    app.querySelector("#brev").onclick = () => { lerCampos(); confirmando = { n: destino().length }; telaEmails(); };
  }
  function telaConfirma() {
    const m = MODELOS[sel.modelo], n = confirmando.n, usado = enviadosHoje(), passa = usado + n > COTA;
    app.innerHTML = `<div class="adh"><h2 class="adk">Confirmar envio</h2></div>
    <div class="card adconf"><img src="img/icone.svg?v=72" class="adtx" alt=""><h3>Mandar "${xe(m.t)}" para ${n} ${n === 1 ? "pessoa" : "pessoas"}?</h3>
      <div class="adlin"><span>Assunto</span><b>${xe(campos.assunto)}</b></div>
      <div class="adlin"><span>Para</span><b>${sel.para === "concurso" ? xe(nomeG(sel.concurso)) + ", quem aceitou e-mails" : "Todo mundo que aceitou e-mails"}</b></div>
      <div class="adlin"><span>Sai de</span><b>Ganbá (time.ganba)</b></div>
      <div class="adlin"><span>Envios de hoje</span><b>${Math.min(COTA, usado + n)} de ${COTA}</b></div>
      <p class="adm">${passa ? `Passa do limite de hoje: ${COTA - usado > 0 ? "os primeiros " + (COTA - usado) + " saem hoje e o resto amanhã" : "sai tudo amanhã"}. ` : ""}Depois de mandar não dá para desfazer. As respostas chegam no Gmail do Ganbá, como hoje.</p>
      <div class="adbts"><button type="button" class="adsec" id="bvolta">Voltar</button><button type="button" class="adpri" id="bmanda">Mandar agora</button></div><p class="admsg" id="msg" role="status"></p></div>`;
    app.querySelector("#bvolta").onclick = () => { confirmando = null; telaEmails(); };
    app.querySelector("#bmanda").onclick = async ev => { ev.target.disabled = true; try { await fila(sel.para, n); confirmando = null; campos = {}; aba = "envios"; history.replaceState(null, "", "#envios"); await carregaEnvios(); tela(); } catch (e) { msg(erroTxt(e)); ev.target.disabled = false; } };
  }
  function telaEnvios() {
    const l = envios.slice().sort((a, b) => (b.criadoEm?.seconds || 0) - (a.criadoEm?.seconds || 0));
    const st = e => e.estado === "enviado" ? ["adok", "✓", `${quando(e.enviadoEm || e.criadoEm)} · ${e.feitos || 0} ${e.feitos === 1 ? "pessoa" : "pessoas"}`]
      : e.estado === "erro" ? ["adok erro", "!", "Não saiu: " + (e.erro || "erro no envio")]
      : e.estado === "enviando" ? ["adok fila", "…", `Saindo aos poucos · ${e.feitos || 0} de ${e.pessoas || "?"}`]
      : ["adok fila", "…", `Na fila, sai nos próximos minutos · ${e.pessoas || 0} ${e.pessoas === 1 ? "pessoa" : "pessoas"}`];
    const para = e => e.para === "teste" ? "Teste para você" : e.para === "concurso" ? xe(nomeG(e.concurso)) : "Todo mundo";
    app.innerHTML = `<div class="adh"><h2 class="adk">Envios</h2><span class="adx">Hoje: ${enviadosHoje()} de ${COTA}</span></div>
    <div class="card adhist">${l.length ? l.map(e => { const [c, i, s] = st(e); return `<div><span class="${c}">${i}</span><p><b>${xe((MODELOS[e.modelo] || {}).t || e.modelo)}</b> · ${para(e)}<br><small>${xe(s)}</small></p></div>`; }).join("") : `<p class="adm">Nenhum e-mail mandado ainda.</p>`}</div>`;
  }
  const msg = t => { const m = document.getElementById("msg"); if (m) m.textContent = t; };
  const erroTxt = e => e && e.code === "permission-denied" ? "O banco não deixou. Confira se esta conta é a de administrador." : "Não deu certo agora. Confira a internet e tente de novo.";

  /* ---------- banco ---------- */
  async function fila(para, n) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const d = { modelo: sel.modelo, assunto: campos.assunto.trim().slice(0, 150) || "Recado do Ganbá", html: montaHtml(campos), para, pessoas: para === "teste" ? 1 : n, estado: "fila", criadoEm: F.serverTimestamp() };
    if (para === "concurso") d.concurso = sel.concurso;
    if (para === "teste") d.testePara = eu.email;
    await F.setDoc(F.doc(db, "envios", id), d);
    await carregaEnvios();
  }
  async function carregaEnvios() { const s = await F.getDocs(F.collection(db, "envios")); envios = s.docs.map(x => ({ id: x.id, ...x.data() })); }
  async function carregaTudo() {
    const [s] = await Promise.all([F.getDocs(F.collection(db, "usuarios")), carregaEnvios(), fetch("grupos.json?v=72").then(r => r.json()).then(g => { grupos = Array.isArray(g) ? g : []; }).catch(() => { })]);
    pessoas = s.docs.map(x => x.data());
  }

  /* ---------- entrar ---------- */
  async function inicia() {
    if (!CFG.apiKey) return aviso("Sem Firebase", "A configuração do Firebase não carregou.");
    F = await import(SDK);
    const fa = F.initializeApp(CFG); auth = F.getAuth(fa); db = F.getFirestore(fa);
    if (CFG.emulador) { F.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); F.connectFirestoreEmulator(db, "127.0.0.1", 8080); }
    try { await F.setPersistence(auth, F.browserLocalPersistence); } catch (e) { }
    try { await F.getRedirectResult(auth); } catch (e) { }
    F.onAuthStateChanged(auth, async u => {
      eu = u;
      if (!u) { aviso("Painel do administrador", "Entre com a sua conta do Google para continuar.", `<button type="button" id="bent">Entrar com o Google</button>`); document.getElementById("bent").onclick = entrar; return; }
      aviso("Conferindo…", "Só um instante.");
      let ok = false; try { ok = (await F.getDoc(F.doc(db, "admins", u.uid))).exists(); } catch (e) { ok = false; }
      if (!ok) return aviso("Área só do administrador", "Esta conta não tem acesso a esta página.", `<a class="btn" href="./">Voltar ao site</a>`);
      try { await carregaTudo(); } catch (e) { return aviso("Não deu para carregar", erroTxt(e), `<button type="button" onclick="location.reload()">Tentar de novo</button>`); }
      tela();
    });
  }
  async function entrar() {
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { await F.signInWithPopup(auth, p); } catch (e) { if (e && e.code === "auth/popup-blocked") return F.signInWithRedirect(auth, p); }
  }
  const abaDoHash = () => { const h = location.hash.slice(1); return ["geral", "emails", "envios"].includes(h) ? h : "geral"; };
  addEventListener("hashchange", () => { aba = abaDoHash(); confirmando = null; if (eu && pessoas) { if (aba === "envios") carregaEnvios().then(tela).catch(tela); else tela(); } });
  aba = abaDoHash();
  aviso("Carregando…", "Só um instante.");
  inicia().catch(() => aviso("Não deu para abrir o painel", "Confira a internet e tente de novo."));
})();
