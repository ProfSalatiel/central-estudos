/* ---------- Conta do Ganbá: login com Google e progresso guardado no Firebase (31/12/2026) ----------
   Decisões dele: Firebase grátis (Spark); guarda só nome, e-mail e progresso; no app sai a aba Backup
   e o progresso do celular vai para o banco no primeiro login; a escolha 10/15 min das Revisões e as
   outras marcas do aparelho também vão para a conta.

   Como funciona:
   - Com js/firebase-config.js vazio, este arquivo não faz nada (o site segue só no aparelho).
   - O progresso continua no localStorage (chave central-estudos:v1), que é o que o app lê. Este arquivo
     só copia para a conta e traz de volta. Não precisa mexer no js/app.js.
   - Cada campo do progresso vira uma "parte" (progresso, tentativas, erros, crono...) e as outras chaves
     central-estudos:* do aparelho viram a parte "preferencias". No banco: usuarios/{uid}/progresso/{parte}.{n}
     com o texto em JSON (partes grandes são cortadas em pedaços de até 300 mil caracteres).
   - Sincronizar: compara o aparelho, a conta e o que foi sincronizado da última vez (chave central-estudos:conta).
     Mudou só aqui: sobe. Mudou só na conta: desce. Mudou nos dois: pergunta qual guardar.
     Antes de trocar o progresso do aparelho, guarda uma cópia em central-estudos:conta-copia.
   - No app Android (window.GanbaApp), o Google não deixa fazer login dentro do WebView. O app nativo faz o login
     e chama window.GanbaConta.tokenGoogle(idToken). Enquanto o app não tiver isso, o botão avisa que chega na próxima versão.
   - Interface: seção "Conta" na engrenagem (js/extras.js), com Entrar, Sincronizar agora, Sair e Apagar minha conta.
   - Comprovante dos títulos Aprovado e Empossado: GanbaConta.guardaComprovante(id, tipo, arquivo) reduz o print
     e guarda em usuarios/{uid}/comprovantes/{id} (o Storage do Firebase não existe mais no plano grátis). */
(() => {
  "use strict";
  const CFG = window.GANBA_FIREBASE || {};
  const LIGADO = !!(CFG.apiKey && CFG.projectId && CFG.appId);
  const NOAPP = !!window.GanbaApp;
  if (!LIGADO) { window.GanbaConta = { ligado: false }; return; }
  /* "Ver como" do painel do administrador: nesta aba o progresso é de mentira (js/vercomo.js), então a conta fica desligada e nada sobe */
  if (window.GANBA_VERCOMO) { window.GanbaConta = { ligado: false, vercomo: true }; return; }
  /* modo de teste: enquanto CFG.soTeste for true, a Conta só aparece para quem abrir o site com ?conta=teste (e some com ?conta=fora) */
  if (CFG.soTeste && !NOAPP) {
    const q = new URLSearchParams(location.search).get("conta"), CT = "central-estudos:conta-teste";
    try { if (q === "teste") localStorage.setItem(CT, "1"); else if (q === "fora") localStorage.removeItem(CT); } catch (e) { }
    let ok = false; try { ok = localStorage.getItem(CT) === "1"; } catch (e) { }
    if (!ok) { window.GanbaConta = { ligado: false }; return; }
  }

  const PRE = "central-estudos:", KEY = PRE + "v1", EST = PRE + "conta", COPIA = PRE + "conta-copia";
  const PEDACO = 300000, MAXPED = 10, LOTE = 3000000;
  const SDK = new URL("vendor/firebase-ganba.js?v=1", document.currentScript ? document.currentScript.src : location.href).href;
  const daConta = k => k.startsWith(PRE + "conta"), fora = k => k === KEY || daConta(k);
  const xe = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) + ":" + s.length; };

  /* ---------- aparelho ---------- */
  const S = Storage.prototype, setO = S.setItem, remO = S.removeItem;
  let aplicando = false;
  const lsSet = (k, v) => setO.call(localStorage, k, v), lsRem = k => remO.call(localStorage, k);
  const estado = () => { try { return JSON.parse(localStorage.getItem(EST) || "null") || {}; } catch (e) { return {}; } };
  const salvaEstado = e => { try { lsSet(EST, JSON.stringify(e)); } catch (x) { } };
  /* qualquer gravação do app numa chave central-estudos:* marca que tem coisa para subir */
  S.setItem = function (k, v) { setO.call(this, k, v); if (this === localStorage && !aplicando && String(k).startsWith(PRE) && !daConta(String(k))) mudou(); };
  S.removeItem = function (k) { remO.call(this, k); if (this === localStorage && !aplicando && String(k).startsWith(PRE) && !daConta(String(k))) mudou(); };

  function lerLocal() {
    let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (e) { d = {}; }
    const prefs = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PRE) && !fora(k)) prefs[k.slice(PRE.length)] = localStorage.getItem(k); }
    return { d, prefs };
  }
  function partesLocais() {
    const { d, prefs } = lerLocal(), out = {};
    for (const [k, v] of Object.entries(d)) if (/^[a-zA-Z]{1,20}$/.test(k) && k !== "preferencias") out[k] = JSON.stringify(v);
    out.preferencias = JSON.stringify(prefs);
    return out;
  }
  const temProgresso = d => !!d && ((d.tentativas || []).length || (d.erros || []).length || (d.estudos || []).length || (d.grifos || []).length || (d.conquistas || []).length || (d.crono && Object.keys(d.crono.feitos || {}).length) || Object.keys(d.progresso || {}).length);
  const resumo = d => { d = d || {}; const dias = new Set((d.estudos || []).map(e => e && e.data).filter(Boolean)); return `${dias.size} dia(s) estudado(s), ${(d.tentativas || []).length} quiz(zes) feito(s) e ${(d.erros || []).length} registro(s) no caderno de erros`; };

  /* ---------- Firebase (só carrega quando precisa) ---------- */
  let F = null, app = null, auth = null, db = null, usuario = null, pronto = null;
  function carrega() {
    if (pronto) return pronto;
    pronto = import(SDK).then(async m => {
      F = m; app = F.initializeApp(CFG); auth = F.getAuth(app); db = F.getFirestore(app);
      if (CFG.emulador) { F.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); F.connectFirestoreEmulator(db, "127.0.0.1", 8080); }
      try { await F.setPersistence(auth, F.browserLocalPersistence); } catch (e) { }
      if (!NOAPP) { try { await F.getRedirectResult(auth); } catch (e) { erro(e); } }
      await new Promise(ok => { let v = false; F.onAuthStateChanged(auth, u => { const antes = usuario && usuario.uid; usuario = u; if (!v) { v = true; ok(); } else if ((u && u.uid) !== antes) entrouOuSaiu(); }); });
      return F;
    });
    pronto.catch(() => { pronto = null; });
    return pronto;
  }

  /* ---------- banco ---------- */
  const ref = (...p) => F.doc(db, "usuarios", usuario.uid, ...p);
  async function lerNuvem(uid) {
    const snap = await F.getDocs(F.collection(db, "usuarios", uid, "progresso"));
    const g = {};
    snap.forEach(s => { const x = s.data(); if (!x || typeof x.p !== "string") return; (g[x.p] = g[x.p] || []).push(x); });
    const out = {};
    for (const [p, ls] of Object.entries(g)) {
      const n = ls[0].n, h = ls[0].h, pe = ls.filter(x => x.h === h).sort((a, b) => a.i - b.i);
      if (pe.length !== n || pe.some((x, i) => x.i !== i)) { out[p] = { quebrada: true, n: Math.max(...ls.map(x => x.n || 1)) }; continue; }
      out[p] = { h, n, json: pe.map(x => x.json).join("") };
    }
    return out;
  }
  /* sobe as partes pedidas; apaga pedaços que sobraram e partes que não existem mais aqui (se apagaSobra) */
  async function enviar(partes, nuvem, apagaSobra) {
    const st = estado(), u = usuario, ops = [];
    for (const [p, json] of Object.entries(partes)) {
      const n = Math.max(1, Math.ceil(json.length / PEDACO)); if (n > MAXPED) throw new Error("A parte " + p + " ficou grande demais para guardar na conta.");
      const h = hash(json);
      for (let i = 0; i < n; i++) ops.push({ set: ["usuarios", u.uid, "progresso", p + "." + i], dados: { p, i, n, h, json: json.slice(i * PEDACO, (i + 1) * PEDACO) }, tam: Math.min(PEDACO, json.length - i * PEDACO) });
      const antes = Math.max(nuvem[p]?.n || 0, (st.n || {})[p] || 0);
      for (let i = n; i < antes; i++) ops.push({ del: ["usuarios", u.uid, "progresso", p + "." + i] });
    }
    if (apagaSobra) for (const [p, x] of Object.entries(nuvem)) if (!(p in partes)) for (let i = 0; i < (x.n || 1); i++) ops.push({ del: ["usuarios", u.uid, "progresso", p + "." + i] });
    const perfil = { nome: (u.displayName || "").slice(0, 80), email: u.email || "", versao: 1, mudadoEm: F.serverTimestamp() };
    Object.assign(perfil, extrasPerfil());
    if (!st.criado || st.uid !== u.uid) { const s = await F.getDoc(ref()); if (!s.exists()) perfil.criadoEm = F.serverTimestamp(); }
    let b = F.writeBatch(db), cont = 0, tam = 0;
    b.set(ref(), perfil, { merge: true });
    for (const o of ops) {
      if (cont >= 450 || tam + (o.tam || 0) > LOTE) { await b.commit(); b = F.writeBatch(db); cont = 0; tam = 0; }
      if (o.set) b.set(F.doc(db, ...o.set), { ...o.dados, em: F.serverTimestamp() }); else b.delete(F.doc(db, ...o.del));
      cont++; tam += o.tam || 0;
    }
    await b.commit();
    const e2 = estado(); e2.uid = u.uid; e2.criado = true; e2.h = e2.h || {}; e2.n = e2.n || {};
    if (e2.uid !== st.uid) { e2.h = {}; e2.n = {}; }
    for (const [p, json] of Object.entries(partes)) { e2.h[p] = hash(json); e2.n[p] = Math.max(1, Math.ceil(json.length / PEDACO)); }
    if (apagaSobra) for (const p of Object.keys(e2.h)) if (!(p in partes)) { delete e2.h[p]; delete e2.n[p]; }
    e2.em = new Date().toISOString(); salvaEstado(e2);
  }
  /* põe no aparelho as partes que vieram da conta e recarrega a página para o app ler de novo */
  function aplicar(nuvem, partes, tudo) {
    guardaCopia();
    const { d } = lerLocal(), novo = tudo ? {} : { ...d };
    let prefs = null;
    for (const p of partes) { const x = nuvem[p]; if (!x || x.quebrada) continue; const v = JSON.parse(x.json); if (p === "preferencias") prefs = v; else novo[p] = v; }
    aplicando = true;
    try {
      lsSet(KEY, JSON.stringify(novo));
      if (prefs && typeof prefs === "object") {
        const tira = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PRE) && !fora(k) && !((k.slice(PRE.length)) in prefs)) tira.push(k); }
        tira.forEach(lsRem);
        for (const [k, v] of Object.entries(prefs)) if (typeof v === "string" && !fora(PRE + k)) lsSet(PRE + k, v);
      }
    } finally { aplicando = false; }
    const e = estado(); e.uid = usuario.uid; e.h = e.h || {}; e.n = e.n || {};
    for (const p of partes) if (nuvem[p] && !nuvem[p].quebrada) { e.h[p] = nuvem[p].h; e.n[p] = nuvem[p].n; }
    e.em = new Date().toISOString(); e.recarregou = true; salvaEstado(e);
    sessionStorage.setItem("ganba-conta-aviso", "Seu progresso da conta foi trazido para este aparelho.");
    location.reload();
  }
  /* o que o painel do administrador vê além de nome e e-mail: se a pessoa aceita e-mails (desligado até ela ligar),
     os concursos do cronograma e o último dia em que estudou. Nada do progresso em si. */
  const ACEITA = PRE + "aceita-email";
  /* teste do painel: enquanto CFG.camposNovos não for true, a chave de e-mail e os campos novos só valem para quem abrir o site com ?conta=novos (some com ?conta=velhos) */
  const NOVOS = (() => { if (CFG.camposNovos) return true; const q = new URLSearchParams(location.search).get("conta"), K = PRE + "conta-novos";
    try { if (q === "novos") localStorage.setItem(K, "1"); else if (q === "velhos") localStorage.removeItem(K); return localStorage.getItem(K) === "1"; } catch (e) { return false; } })();
  function extrasPerfil() {
    if (!NOVOS) return {};
    const { d, prefs } = lerLocal(), a = (d.crono && d.crono.auto) || {}, lista = x => Array.isArray(x) ? x : [];
    const concursos = [...new Set([...lista(a.grupos), a.grupo].filter(x => typeof x === "string" && /^[\w-]{1,40}$/.test(x)))].slice(0, 20);
    const dias = lista(d.estudos).map(e => e && e.data).filter(x => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    const ex = { aceitaEmail: prefs["aceita-email"] === "1", concursos };
    if (dias.length) ex.ultimoDia = dias[dias.length - 1];
    return ex;
  }
  /* quem toca em "Não quero mais receber" num e-mail fica com saiuEm no perfil (o script do Gmail do Ganbá grava).
     Se isso for mais novo que a última vez que a pessoa ligou a chave, a chave desliga também no aparelho. */
  let saidaVista = false;
  async function confereSaida() {
    if (saidaVista || !NOVOS) return; saidaVista = true;
    try {
      if (localStorage.getItem(ACEITA) !== "1") return;
      const s = await F.getDoc(ref()), x = s.exists() ? s.data() : null;
      const saiu = x && x.saiuEm && x.saiuEm.toMillis ? x.saiuEm.toMillis() : 0, ligou = Date.parse(localStorage.getItem(ACEITA + "-em") || "") || 0;
      if (saiu && saiu > ligou) localStorage.setItem(ACEITA, "0");
    } catch (e) { }
  }
  function guardaCopia() { try { lsSet(COPIA, JSON.stringify({ em: new Date().toISOString(), ...lerLocal() })); } catch (e) { } }

  /* ---------- sincronizar ---------- */
  let ocupado = null, sujo = false, timer = 0, status = "", ultimaPuxada = 0;
  function mudou() { sujo = true; if (!usuario) return; clearTimeout(timer); timer = setTimeout(() => sincroniza(false).catch(erro), 5000); mostra("Salvando na conta…"); }
  function sincroniza(perguntar) {
    if (ocupado) return ocupado.then(() => sujo ? sincroniza(perguntar) : null);
    ocupado = (async () => {
      if (!usuario) return;
      if (!navigator.onLine) { mostra("Sem internet. O progresso fica no aparelho e sobe quando a internet voltar."); return; }
      sujo = false; mostra("Salvando na conta…");
      const st = estado(), uid = usuario.uid, loc = partesLocais(), lh = {}; for (const [p, j] of Object.entries(loc)) lh[p] = hash(j);
      const nuvem = await lerNuvem(uid); ultimaPuxada = Date.now();
      await confereSaida();
      const temNuvem = Object.values(nuvem).some(x => !x.quebrada);
      const { d } = lerLocal();
      if (!temNuvem) { await enviar(loc, nuvem, false); if (temProgresso(d)) avisa("Seu progresso deste aparelho agora está guardado na sua conta."); return fim(); }
      if (st.uid !== uid) {
        const dn = { estudos: pj(nuvem.estudos), tentativas: pj(nuvem.tentativas), erros: pj(nuvem.erros) };
        const iguais = [...new Set([...Object.keys(lh), ...Object.keys(nuvem)])].every(p => nuvem[p] && !nuvem[p].quebrada && nuvem[p].h === lh[p]);
        if (iguais) { const e = estado(); e.uid = uid; e.criado = true; e.h = {}; e.n = {}; for (const [p, x] of Object.entries(nuvem)) { e.h[p] = x.h; e.n[p] = x.n; } salvaEstado(e); return fim(); }
        if (!temProgresso(d)) return aplicar(nuvem, Object.keys(nuvem), true);
        const qual = await escolhe(resumo(d), resumo(dn));
        if (qual === "conta") return aplicar(nuvem, Object.keys(nuvem), true);
        if (qual === "aparelho") { await enviar(loc, nuvem, true); avisa("O progresso deste aparelho ficou guardado na conta."); return fim(); }
        mostra("Sincronização parada até você escolher."); return;
      }
      const subir = {}, descer = [], briga = [];
      for (const p of new Set([...Object.keys(lh), ...Object.keys(nuvem)])) {
        const b = (st.h || {})[p], l = lh[p], nx = nuvem[p], n = nx && !nx.quebrada ? nx.h : undefined;
        if (nx && nx.quebrada) { if (l !== undefined) subir[p] = loc[p]; continue; }
        if (l === n) continue;
        if (n === b || n === undefined) { if (l !== undefined) subir[p] = loc[p]; }
        else if (l === b || l === undefined) descer.push(p);
        else briga.push(p);
      }
      if (briga.length) {
        const qual = await escolhe(resumo(d), resumo({ estudos: pj(nuvem.estudos) ?? d.estudos, tentativas: pj(nuvem.tentativas) ?? d.tentativas, erros: pj(nuvem.erros) ?? d.erros }), true);
        if (qual === "conta") descer.push(...briga); else if (qual === "aparelho") briga.forEach(p => subir[p] = loc[p]); else { mostra("Sincronização parada até você escolher."); return; }
      }
      if (Object.keys(subir).length) await enviar(subir, nuvem, false);
      if (descer.length) return aplicar(nuvem, descer, false);
      fim();
    })().catch(e => { erro(e); }).finally(() => { ocupado = null; });
    return ocupado;
  }
  const pj = x => { try { return x && !x.quebrada ? JSON.parse(x.json) : undefined; } catch (e) { return undefined; } };
  function fim() { const h = new Date(); mostra("Tudo salvo na conta às " + String(h.getHours()).padStart(2, "0") + ":" + String(h.getMinutes()).padStart(2, "0") + "."); }

  /* ---------- entrar, sair, apagar ---------- */
  async function entrar() {
    await carrega();
    if (NOAPP) {
      if (typeof window.GanbaApp.entrarComGoogle === "function") { mostra("Abrindo o login do Google…"); window.GanbaApp.entrarComGoogle(); }
      else avisa("O login no app chega na próxima versão do Ganbá para Android.");
      return;
    }
    const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { await F.signInWithPopup(auth, p); }
    catch (e) { if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return F.signInWithRedirect(auth, p); if (e && e.code === "auth/popup-closed-by-user") return; throw e; }
  }
  /* o app Android chama isto depois do login nativo do Google */
  async function tokenGoogle(idToken) {
    try { await carrega(); const c = F.GoogleAuthProvider.credential(idToken); if (pedeReauth) { const r = pedeReauth; pedeReauth = null; await F.reauthenticateWithCredential(usuario, c); r(); } else await F.signInWithCredential(auth, c); }
    catch (e) { erro(e); }
  }
  let pedeReauth = null;
  async function sair() {
    if (!usuario) return;
    if (sujo || ocupado) { try { await sincroniza(false); } catch (e) { } }
    if (sujo && !confirm("Ainda tem progresso que não subiu para a conta (talvez falte internet). Sair mesmo assim? Ele continua neste aparelho.")) return;
    await F.signOut(auth); const e = estado(); delete e.uid; delete e.h; delete e.n; delete e.criado; salvaEstado(e);
    avisa("Você saiu da conta. O progresso continua neste aparelho.");
  }
  async function apagarConta() {
    if (!usuario) return;
    if (!confirm("Apagar a sua conta do Ganbá e todo o progresso guardado nela? Isso não tem volta. O progresso deste aparelho continua aqui.")) return;
    mostra("Apagando a conta…");
    try {
      await reautentica();
      const uid = usuario.uid;
      for (const sub of ["progresso", "comprovantes"]) { const sn = await F.getDocs(F.collection(db, "usuarios", uid, sub)); let b = F.writeBatch(db), c = 0; for (const s of sn.docs) { b.delete(s.ref); if (++c >= 450) { await b.commit(); b = F.writeBatch(db); c = 0; } } await b.commit(); }
      await F.deleteDoc(F.doc(db, "usuarios", uid));
      await F.deleteUser(usuario);
      salvaEstado({}); avisa("Sua conta e o progresso guardado nela foram apagados.");
    } catch (e) { erro(e); }
  }
  /* o Firebase pede um login recente para apagar a conta */
  async function reautentica() {
    const t = usuario.metadata && usuario.metadata.lastSignInTime ? Date.parse(usuario.metadata.lastSignInTime) : 0;
    if (Date.now() - t < 4 * 60 * 1000) return;
    if (NOAPP) { if (typeof window.GanbaApp.entrarComGoogle !== "function") throw new Error("Atualize o app para apagar a conta por aqui, ou mande um e-mail como explica a página de privacidade."); await new Promise(ok => { pedeReauth = ok; window.GanbaApp.entrarComGoogle(); }); return; }
    await F.reauthenticateWithPopup(usuario, new F.GoogleAuthProvider());
  }

  /* ---------- comprovante dos títulos (print da lista de aprovados ou do termo de posse) ---------- */
  async function guardaComprovante(id, tipo, arquivo, concurso) {
    if (!usuario) throw new Error("Entre com a sua conta para guardar o comprovante.");
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || !["aprovado", "empossado"].includes(tipo)) throw new Error("Comprovante inválido.");
    const img = await reduz(arquivo);
    await F.setDoc(F.doc(db, "usuarios", usuario.uid, "comprovantes", id), { tipo, concurso: String(concurso || "").slice(0, 120), img, em: F.serverTimestamp() });
    return true;
  }
  async function reduz(arquivo) {
    const bm = await createImageBitmap(arquivo);
    for (const [lado, q] of [[1400, .72], [1200, .6], [1000, .5], [800, .45]]) {
      const k = Math.min(1, lado / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
      c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", q); if (url.length < 700000) return url;
    }
    throw new Error("A imagem ficou grande demais. Tente um print menor.");
  }

  /* ---------- tela ---------- */
  const css = document.createElement("style");
  css.textContent = `#gbconta .gbconta{border-radius:18px;padding:14px;margin:6px 0 14px}
#gbconta p{margin:0}#gbconta svg{width:18px;height:18px;flex:none}#gbconta .gbtopo{display:flex;gap:12px;align-items:center;margin-bottom:12px}
#gbconta .gbtit{display:block;font-size:1.02rem}#gbconta .gbtopo p,#gbconta .gbmail{font-size:.88rem;opacity:.82;line-height:1.4}
#gbconta .gbtx{width:52px;height:52px;flex:none;border-radius:50%;background:radial-gradient(#5A2672,#2B1034);border:2px solid #FFC94D;overflow:hidden;display:grid;place-items:center}#gbconta .gbtx svg{width:100%;height:100%}
#gbconta .gbav{width:52px;height:52px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:800;font-size:1.3rem;overflow:hidden}#gbconta .gbav img{width:100%;height:100%;object-fit:cover;display:block}
#gbconta .gbavw{position:relative;flex:none}#gbconta .gbmini{width:28px;height:28px;border-radius:50%;padding:0;flex:none}#gbconta .gbmini svg{width:15px;height:15px}
#gbconta .gbmini svg path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#gbconta .gbavlap{position:absolute;right:-6px;bottom:-4px;width:26px;height:26px}
#gbconta .gbquem{min-width:0;flex:1}#gbconta .gbnomel{display:flex;align-items:center;gap:6px}#gbconta .gbnomel .gbtit{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#gbconta .gbnomef{display:flex;gap:6px;align-items:center;margin-bottom:6px}#gbconta .gbnomef input:focus{outline:2px solid #FFE08A;outline-offset:1px}#gbconta .gbnomef input{flex:1;min-width:0;font:inherit;font-weight:700;border-radius:10px;padding:6px 10px}
#gbconta .gbmail{display:block;overflow:hidden;text-overflow:ellipsis}#gbconta .gbtirafoto{background:none;border:0;padding:4px 0 0;font-size:.8rem;text-decoration:underline;color:inherit;opacity:.8}
#gbconta button{font:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px}
#gbconta .gbentrar{width:100%;min-height:50px;border-radius:999px;font-weight:700;font-size:1rem}
#gbconta .gbg{width:30px;height:30px;border-radius:50%;background:#fff;display:grid;place-items:center}#gbconta .gbg svg{width:18px;height:18px}
#gbconta .gbst{font-size:.86rem;opacity:.85;margin-top:8px;min-height:1px}#gbconta .gbst:empty{display:none}
#gbconta .gbpill{display:flex;gap:8px;align-items:center;border-radius:12px;padding:8px 10px;margin:0 0 12px;opacity:1}
#gbconta .gbpill svg path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#gbconta .gbacoes{display:flex;gap:8px}#gbconta .gbb{flex:1;min-height:46px;border-radius:14px;font-weight:700;padding:0 12px}
#gbconta .gbb svg path,#gbconta .gbx svg path{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#gbconta .gbsec{flex:0 0 auto}#gbconta .gbpe{display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:8px;flex-wrap:wrap}
#gbconta .gbx{background:none;border:0;color:#FF8F86;padding:4px 0;font-size:.86rem;gap:6px}#gbconta .gbx svg{width:16px;height:16px}
#gbconta .gbpriv{font-size:.86rem;color:inherit;opacity:.8}#gbconta .gbfora .gbpriv{display:block;text-align:center;margin-top:10px}
html.gbsemback #nlista li:has(a[href="#backup"]){display:none}
#gbesc{max-width:420px;border:0;border-radius:16px;padding:18px}#gbesc::backdrop{background:#0008}#gbesc .row{display:flex;flex-direction:column;gap:8px;margin-top:12px}
/* visual escolhido por ele (31/12): Roxo do texugo */
#gbconta .gbconta{background:linear-gradient(160deg,#5B2A70,#2E1538);border:1.5px solid #FFC94D;box-shadow:inset 0 0 0 3px #2B1932}
#gbconta .gbentrar,#gbconta .gbprim{background:#FFC94D;border:0;color:#3A2400;box-shadow:0 4px 0 #B8821E}
#gbconta .gbsec{background:#2B1932;border:0;color:#FFC94D}
#gbconta .gbav{background:#FFC94D;color:#4C215D;box-shadow:0 0 0 2px #FFC94D}
#gbconta .gblap{background:#0000;border:0;color:#FFE08A;opacity:.85}#gbconta .gbavlap{background:#FFC94D;color:#3A2400;border:2px solid #2E1538}
#gbconta .gbnomef input{background:#0004;border:1.5px solid #FFC94D;color:#fff}#gbconta .gbnomef .gbmini{background:#FFC94D;border:0;color:#3A2400}
#gbconta .gbpill{background:#0003;color:#FFE08A}
#gbconta .gbadm{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:10px;min-height:44px;border-radius:12px;background:#FFC94D;color:#4C215D;font-weight:800;text-decoration:none}
#gbconta .gbadm svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4}
#gbconta .gbemail{display:flex;gap:10px;align-items:flex-start;margin:12px 0 2px;padding:10px 12px;border-radius:12px;background:#0003;color:#fff;cursor:pointer}
#gbconta .gbemail input{flex:none;width:22px;height:22px;margin:1px 0 0;accent-color:#FFC94D}
#gbconta .gbemail b{display:block;font-size:.95rem}#gbconta .gbemail small{display:block;font-size:.82rem;opacity:.85;line-height:1.35;margin-top:2px}
`;
  document.head.append(css);
  if (NOAPP) document.documentElement.classList.add("gbsemback");
  const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"/></svg>';
  const IC = { sinc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.6M4 12a8 8 0 0 1 13.7-5.6"/><path d="M18 2.8v4h-4M6 21.2v-4h4"/></svg>',
    sair: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/></svg>',
    lapis: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    lixo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
    nuvem: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18.5h10.5a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.2A3.5 3.5 0 0 0 7 18.5z"/><path class="ok" d="M9.3 13.6l2 2 3.6-3.8"/></svg>' };
  function secao() {
    const txg = () => { const t = document.querySelector("#gxeng-f .gxtxc"); return t ? t.innerHTML.replace(/viewBox="[^"]*"/, 'viewBox="66 112 178 178"') : ""; };
    const rodapeLinks = `<a class="gbpriv" href="privacidade.html">O que o Ganbá guarda</a>`;
    if (!usuario) return `<div id="gbconta"><h3>Conta</h3><section class="gbconta gbfora"><div class="gbtopo"><span class="gbtx" aria-hidden="true">${txg()}</span><div><b class="gbtit">Guarde seu progresso</b><p>Entre com o Google e continue de onde parou em qualquer aparelho. Sem entrar, tudo fica só neste aparelho.</p></div></div>
      <button type="button" class="gbentrar" data-gbc="entrar"><span class="gbg">${G}</span><span>Entrar com o Google</span></button><p class="gbst" id="gbst" aria-live="polite">${xe(status)}</p>${rodapeLinks}</section></div>`;
    const pf = perfilLocal(), nome = pf.nome || usuario.displayName || "você", ini = (nome.trim()[0] || "G").toUpperCase();
    const foto = pf.foto || usuario.photoURL || "";
    const av = foto ? `<img src="${xe(foto)}" alt="" referrerpolicy="no-referrer">` : xe(ini);
    const nomeHtml = editandoNome
      ? `<form class="gbnomef" data-gbf="nome"><input id="gbnomei" maxlength="40" value="${xe(nome)}" aria-label="Seu nome" autocomplete="name"><button type="submit" class="gbmini" aria-label="Salvar nome">${IC.ok}</button></form>`
      : `<span class="gbnomel"><b class="gbtit">${xe(nome)}</b><button type="button" class="gbmini gblap" data-gbe="nome" aria-label="Editar nome">${IC.lapis}</button></span>`;
    return `<div id="gbconta"><h3>Conta</h3><section class="gbconta gbdentro"><div class="gbtopo"><span class="gbavw"><span class="gbav">${av}</span><button type="button" class="gbmini gbavlap" data-gbe="foto" aria-label="Trocar foto">${IC.lapis}</button><input type="file" accept="image/*" id="gbfotoi" hidden></span><div class="gbquem">${nomeHtml}<span class="gbmail">${xe(usuario.email || "")}</span>${pf.foto ? `<button type="button" class="gbtirafoto" data-gbe="tirafoto">Usar a foto do Google</button>` : ""}</div></div>
      <p class="gbst gbpill" id="gbst" aria-live="polite">${IC.nuvem}<span>${xe(status || "Seu progresso fica guardado na conta.")}</span></p>
      ${NOVOS ? "" : "<!--"}<label class="gbemail"><input type="checkbox" id="gbemaili"${localStorage.getItem(ACEITA) === "1" ? " checked" : ""}><span><b>Quero receber e-mails do Ganbá</b><small>Materiais novos, prazos e avisos. Dá para desligar quando quiser.</small></span></label>${NOVOS ? "" : "-->"}
      <div class="gbacoes"><button type="button" class="gbb gbprim" data-gbc="sinc">${IC.sinc}<span>Sincronizar agora</span></button><button type="button" class="gbb gbsec" data-gbc="sair">${IC.sair}<span>Sair</span></button></div>
      ${admin.uid === usuario.uid && admin.sim ? `<a class="gbadm" href="admin.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="4.5" y="11" width="15" height="10" rx="2.5"/></svg><span>Área do administrador</span></a>` : ""}
      <div class="gbpe"><button type="button" class="gbx" data-gbc="apagar">${IC.lixo}<span>Apagar minha conta</span></button>${rodapeLinks}</div></section></div>`;
  }
  function mostra(t) { status = t; const el = document.getElementById("gbst"); if (el) { const sp = el.querySelector("span"); (sp || el).textContent = t; } }
  function poe() {
    const d = document.getElementById("gxeng-f"); if (!d || !d.open) return;
    if (usuario && admin.uid !== usuario.uid) { const u = usuario.uid; admin = { uid: u, sim: false }; F.getDoc(F.doc(db, "admins", u)).then(x => { if (admin.uid === u && x.exists()) { admin.sim = true; poe(); } }).catch(() => { }); }
    const velho = d.querySelector("#gbconta"), novo = document.createElement("div"); novo.innerHTML = secao(); const s = novo.firstChild;
    if (velho) velho.replaceWith(s); else { const alvo = d.querySelector(".gxcab"); if (!alvo) return; alvo.after(s); }
    s.querySelectorAll("[data-gbc]").forEach(b => b.onclick = () => { const a = b.dataset.gbc; b.disabled = true;
      const f = a === "entrar" ? entrar : a === "sinc" ? () => sincroniza(true) : a === "sair" ? sair : apagarConta;
      Promise.resolve().then(f).catch(erro).finally(() => { b.disabled = false; poe(); }); });
    s.querySelectorAll("[data-gbe]").forEach(b => b.onclick = () => {
      const a = b.dataset.gbe;
      if (a === "nome") { editandoNome = true; poe(); const i = document.getElementById("gbnomei"); if (i) { i.focus(); i.select(); } }
      else if (a === "foto") document.getElementById("gbfotoi")?.click();
      else if (a === "tirafoto") { const pf = perfilLocal(); delete pf.foto; salvaPerfil(pf); poe(); }
    });
    const em = s.querySelector("#gbemaili"); if (em) em.onchange = () => { localStorage.setItem(ACEITA + "-em", new Date().toISOString()); localStorage.setItem(ACEITA, em.checked ? "1" : "0"); avisa(em.checked ? "Pronto, você vai receber os e-mails do Ganbá." : "Pronto, não mandamos mais e-mails para você."); };
    const fi = s.querySelector("#gbfotoi"); if (fi) fi.onchange = () => { const f = fi.files && fi.files[0]; if (!f) return;
      fotoQuadrada(f).then(url => { const pf = perfilLocal(); pf.foto = url; salvaPerfil(pf); poe(); avisa("Foto trocada."); }).catch(() => avisa("Não deu para usar essa imagem. Tente outra.")); };
    const nf = s.querySelector("[data-gbf=nome]"); if (nf) {
      const i = nf.querySelector("input");
      nf.onsubmit = ev => { ev.preventDefault(); const v = i.value.replace(/\s+/g, " ").trim().slice(0, 40); const pf = perfilLocal(); if (v && v !== (usuario.displayName || "")) pf.nome = v; else delete pf.nome; salvaPerfil(pf); editandoNome = false; poe(); };
      i.onkeydown = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); editandoNome = false; poe(); } };
    }
  }
  /* perfil que a pessoa escolhe (nome e foto): fica em central-estudos:perfil e vai junto com as preferências para a conta */
  let editandoNome = false;
  /* botão da Área do administrador: só aparece para quem tem admins/{uid} no banco (as regras deixam cada um ver só o próprio) */
  let admin = { uid: null, sim: false };
  const PERFIL = PRE + "perfil";
  function perfilLocal() { try { const v = JSON.parse(localStorage.getItem(PERFIL) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function salvaPerfil(pf) { if (Object.keys(pf).length) localStorage.setItem(PERFIL, JSON.stringify(pf)); else localStorage.removeItem(PERFIL); }
  function fotoQuadrada(f) {
    return new Promise((ok, nao) => { const u = URL.createObjectURL(f), im = new Image();
      im.onload = () => { const l = Math.min(im.width, im.height), t = 160, c = document.createElement("canvas"); c.width = c.height = t;
        c.getContext("2d").drawImage(im, (im.width - l) / 2, (im.height - l) / 2, l, l, 0, 0, t, t); URL.revokeObjectURL(u); ok(c.toDataURL("image/jpeg", 0.82)); };
      im.onerror = () => { URL.revokeObjectURL(u); nao(); }; im.src = u; });
  }
  new MutationObserver(() => { const d = document.getElementById("gxeng-f"); if (d && d.open && !d.querySelector("#gbconta")) poe(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
  function avisa(t) {
    mostra(t); let el = document.getElementById("gbtoast");
    if (!el) { el = document.createElement("div"); el.id = "gbtoast"; el.className = "aviso"; el.setAttribute("role", "status"); el.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:10;max-width:600px;margin:0 auto"; document.body.append(el); }
    el.textContent = t; clearTimeout(avisa.t); avisa.t = setTimeout(() => el.remove(), 6000);
  }
  const MSG = { "auth/network-request-failed": "Sem internet agora. Tente de novo quando a internet voltar.", "auth/unauthorized-domain": "Este endereço ainda não foi liberado no Firebase (Domínios autorizados).", "permission-denied": "O banco recusou a gravação. Confira as regras do Firestore.", "auth/requires-recent-login": "Entre de novo para confirmar que é você e tente outra vez." };
  function erro(e) { console.warn("Ganbá conta:", e); avisa(MSG[e && e.code] || (e && e.message && !e.code ? e.message : "Não deu para falar com a conta agora. Seu progresso continua neste aparelho.")); }
  function escolhe(aqui, conta, briga) {
    return new Promise(ok => {
      let d = document.getElementById("gbesc"); if (!d) { d = document.createElement("dialog"); d.id = "gbesc"; document.body.append(d); }
      d.innerHTML = `<h2>Qual progresso guardar?</h2><p>${briga ? "O progresso mudou neste aparelho e em outro aparelho com a mesma conta." : "Este aparelho e a sua conta têm progressos diferentes."}</p>
        <p><b>Neste aparelho:</b> ${xe(aqui)}.</p><p><b>Na conta:</b> ${xe(conta)}.</p><p class="gbst">O que não for escolhido fica numa cópia guardada neste aparelho.</p>
        <div class="row"><button type="button" class="btn main" data-q="conta">Ficar com o da conta</button><button type="button" class="btn" data-q="aparelho">Ficar com o deste aparelho</button><button type="button" class="btn" data-q="">Decidir depois</button></div>`;
      d.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { d.close(); ok(b.dataset.q || null); });
      d.oncancel = () => ok(null); d.showModal();
    });
  }
  function rodape() { const p = document.querySelector("footer > p"); if (!p) return; if (!rodape.orig) rodape.orig = p.textContent; p.textContent = usuario ? "Seu progresso fica guardado na sua conta Google do Ganbá e também neste aparelho." : rodape.orig; }
  function entrouOuSaiu() { rodape(); poe(); if (usuario) sincroniza(false); }

  /* começa: se a pessoa já entrou antes, carrega o Firebase e sincroniza ao abrir */
  const aviso0 = sessionStorage.getItem("ganba-conta-aviso"); if (aviso0) { sessionStorage.removeItem("ganba-conta-aviso"); setTimeout(() => avisa(aviso0), 800); }
  if (estado().uid || NOAPP) carrega().then(() => { rodape(); if (usuario) sincroniza(false); poe(); }).catch(() => { });
  addEventListener("online", () => { if (usuario && sujo) sincroniza(false); });
  document.addEventListener("visibilitychange", () => {
    if (!usuario) return;
    if (document.visibilityState === "hidden" && sujo) { clearTimeout(timer); sincroniza(false); }
    if (document.visibilityState === "visible" && Date.now() - ultimaPuxada > 120000) sincroniza(false);
  });
  window.GanbaConta = { ligado: true, entrar, sair, apagarConta, sincroniza: () => sincroniza(true), tokenGoogle, guardaComprovante, usuario: () => usuario && { nome: usuario.displayName, email: usuario.email } };
})();
