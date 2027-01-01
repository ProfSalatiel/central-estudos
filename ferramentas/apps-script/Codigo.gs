/* Envios de e-mail do Ganbá.
   Roda na conta Google do Ganbá (time.ganba), dona do projeto ganba-teimoso no Firebase.
   A cada 10 minutos olha a coleção "envios" do banco. O painel do administrador (admin.html) põe os envios lá;
   só a conta de administrador consegue pôr (regras do Firestore). Este script manda pelo Gmail do Ganbá,
   só para quem ligou "Quero receber e-mails do Ganbá", e anota quem já recebeu.
   Limite do Gmail comum: 100 pessoas por dia. O que passar disso sai no dia seguinte, sem repetir ninguém.
   O link "Não quero mais receber" de cada e-mail abre este script como página (doGet) e desliga os e-mails da pessoa.
   Boas-vindas: quem cria a conta depois da instalação recebe uma vez o e-mail de boas-vindas (email/boas-vindas-automatico.html do site).
   Quem já recebeu fica anotado na coleção boasVindas (fechada para o site; só este script mexe nela).

   Passo a passo para instalar: docs/painel-admin.md */

const PROJETO = "ganba-teimoso";
const BASE = "https://firestore.googleapis.com/v1/projects/" + PROJETO + "/databases/(default)/documents";
const POR_RODADA = 40; // uma rodada não pode passar de 6 minutos
const SITE = "https://profsalatiel.github.io/central-estudos/";
const ASSUNTO_BOAS = "Bora remar até a posse, [nome]!";

/* ---------- rodar uma vez, à mão ---------- */
function instalar() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "rodar") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("rodar").timeBased().everyMinutes(10).create();
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty("SEGREDO")) p.setProperty("SEGREDO", Utilities.getUuid() + Utilities.getUuid());
  if (!p.getProperty("INICIO")) p.setProperty("INICIO", new Date().toISOString()); // boas-vindas só para quem entrar daqui em diante
  testar();
  Logger.log("Pronto: o script vai olhar a fila a cada 10 minutos.");
}
function testar() {
  const r = fs("GET", "/envios?pageSize=1");
  Logger.log(r.getResponseCode() === 200 ? "Banco: OK" : "Banco: ERRO " + r.getResponseCode() + " " + r.getContentText().slice(0, 300));
  Logger.log("E-mails que ainda dá para mandar hoje: " + MailApp.getRemainingDailyQuota());
  Logger.log("Endereço para sair dos e-mails: " + (linkSair("teste") || "ainda não publicado como app da Web"));
}

/* ---------- a cada 10 minutos ---------- */
function rodar() {
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(1000)) return;
  try {
    const fila = consulta("envios", { fieldFilter: { field: { fieldPath: "estado" }, op: "IN", value: { arrayValue: { values: [{ stringValue: "fila" }, { stringValue: "enviando" }] } } } })
      .sort((a, b) => String(a.dados.criadoEm).localeCompare(String(b.dados.criadoEm)));
    try { boasVindas(); } catch (e) { console.warn("Boas-vindas: " + e); }
    if (!fila.length) return;
    let pessoas = null;
    for (const e of fila) {
      let sobra = Math.min(MailApp.getRemainingDailyQuota(), POR_RODADA);
      if (sobra <= 0) return;
      try {
        let lista;
        if (e.dados.para === "teste") lista = [{ uid: "teste", email: e.dados.testePara, nome: "" }];
        else {
          if (!pessoas) pessoas = consulta("usuarios", { fieldFilter: { field: { fieldPath: "aceitaEmail" }, op: "EQUAL", value: { booleanValue: true } } })
            .map(x => ({ uid: x.id, email: x.dados.email, nome: x.dados.nome || "", concursos: x.dados.concursos || [] }))
            .filter(x => x.email);
          lista = e.dados.para === "concurso" ? pessoas.filter(x => x.concursos.indexOf(e.dados.concurso) >= 0) : pessoas;
        }
        const feitos = e.dados.feitosUids || [], ja = new Set(feitos), falta = lista.filter(x => !ja.has(x.uid));
        for (const x of falta) {
          if (sobra <= 0) break;
          const nome = (x.nome || "").trim().split(/\s+/)[0] || "você";
          const html = e.dados.html.split("[nome]").join(escapa(nome)).split("[sair]").join(x.uid === "teste" ? "#" : linkSair(x.uid));
          MailApp.sendEmail({ to: x.email, subject: e.dados.assunto.split("[nome]").join(nome), htmlBody: html, body: "Abra este e-mail num aplicativo que mostre imagens para ver o recado do Ganbá.", name: "Ganbá" });
          feitos.push(x.uid); sobra--;
        }
        const acabou = feitos.length >= lista.length || lista.every(x => feitos.indexOf(x.uid) >= 0);
        grava("envios/" + e.id, { estado: acabou ? "enviado" : "enviando", feitos: feitos.length, feitosUids: feitos, enviadoEm: new Date() });
      } catch (erro) {
        grava("envios/" + e.id, { estado: "erro", erro: String(erro && erro.message || erro).slice(0, 200) });
      }
    }
  } finally { trava.releaseLock(); }
}

/* ---------- boas-vindas automáticas ---------- */
function boasVindas() {
  const inicio = PropertiesService.getScriptProperties().getProperty("INICIO");
  if (!inicio) return;
  const novos = consulta("usuarios", { fieldFilter: { field: { fieldPath: "criadoEm" }, op: "GREATER_THAN", value: { timestampValue: inicio } } });
  if (!novos.length) return;
  const ja = new Set(consulta("boasVindas", null).map(x => x.id));
  const falta = novos.filter(x => !ja.has(x.id) && x.dados.email);
  if (!falta.length) return;
  const r = UrlFetchApp.fetch(SITE + "email/boas-vindas-automatico.html?v=" + Date.now(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error("Não achei o modelo de boas-vindas no site");
  const modelo = r.getContentText();
  for (const x of falta) {
    if (MailApp.getRemainingDailyQuota() <= 0) return;
    const nome = (x.dados.nome || "").trim().split(/\s+/)[0] || "você";
    MailApp.sendEmail({ to: x.dados.email, subject: ASSUNTO_BOAS.split("[nome]").join(nome), htmlBody: modelo.split("[nome]").join(escapa(nome)), body: "Boas-vindas ao Ganbá! Abra este e-mail num aplicativo que mostre imagens para ver o recado.", name: "Ganbá" });
    const c = fs("PATCH", "/boasVindas/" + x.id, { fields: { em: { timestampValue: new Date().toISOString() } } });
    if (c.getResponseCode() !== 200) throw new Error("Banco: " + c.getResponseCode());
  }
}

/* ---------- "Não quero mais receber" ---------- */
function linkSair(uid) {
  const url = ScriptApp.getService().getUrl();
  return url ? url + "?u=" + encodeURIComponent(uid) + "&t=" + assina(uid) : "";
}
function assina(uid) {
  const s = PropertiesService.getScriptProperties().getProperty("SEGREDO") || "";
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(uid, s)).replace(/=+$/, "").slice(0, 32);
}
function doGet(e) {
  const uid = String(e && e.parameter && e.parameter.u || ""), t = String(e && e.parameter && e.parameter.t || "");
  let ok = false;
  if (/^[A-Za-z0-9_-]{1,128}$/.test(uid) && t && t === assina(uid)) {
    const r = fs("PATCH", "/usuarios/" + uid + "?updateMask.fieldPaths=aceitaEmail&updateMask.fieldPaths=saiuEm&currentDocument.exists=true", { fields: { aceitaEmail: { booleanValue: false }, saiuEm: { timestampValue: new Date().toISOString() } } });
    ok = r.getResponseCode() === 200 || r.getResponseCode() === 404;
  }
  const tit = ok ? "Pronto, você não recebe mais e-mails do Ganbá" : "Não deu para abrir este link";
  const txt = ok ? "Se mudar de ideia, é só ligar de novo \"Quero receber e-mails do Ganbá\" na sua Conta, na engrenagem do site." : "Confira se o link está inteiro ou desligue os e-mails na sua Conta, na engrenagem do site.";
  return HtmlService.createHtmlOutput('<div style="font-family:Arial,sans-serif;max-width:480px;margin:40px auto;padding:24px;border-radius:16px;background:#3A1747;color:#F7F0FA;text-align:center"><h2 style="color:#FFC94D">' + tit + '</h2><p>' + txt + '</p><p><a style="color:#FFC94D" href="https://profsalatiel.github.io/central-estudos/">Abrir o Ganbá</a></p></div>')
    .setTitle("Ganbá").addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/* ---------- banco (REST do Firestore com a própria conta do Ganbá) ---------- */
function fs(metodo, caminho, corpo) {
  const op = { method: metodo, muteHttpExceptions: true, contentType: "application/json", headers: { Authorization: "Bearer " + ScriptApp.getOAuthToken(), "x-goog-user-project": PROJETO } };
  if (corpo) op.payload = JSON.stringify(corpo);
  return UrlFetchApp.fetch(BASE + caminho, op);
}
function consulta(colecao, where) {
  const q = { from: [{ collectionId: colecao }] }; if (where) q.where = where;
  const r = fs("POST", ":runQuery", { structuredQuery: q });
  if (r.getResponseCode() !== 200) throw new Error("Banco: " + r.getResponseCode() + " " + r.getContentText().slice(0, 200));
  return JSON.parse(r.getContentText()).filter(x => x.document).map(x => ({ id: x.document.name.split("/").pop(), dados: de(x.document.fields || {}) }));
}
function grava(caminho, obj) {
  const mask = Object.keys(obj).map(k => "updateMask.fieldPaths=" + k).join("&");
  const r = fs("PATCH", "/" + caminho + "?" + mask + "&currentDocument.exists=true", { fields: para(obj) });
  if (r.getResponseCode() !== 200) throw new Error("Banco: " + r.getResponseCode());
}
function valor(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(valor);
  if ("mapValue" in v) return de(v.mapValue.fields || {});
  return null;
}
function de(f) { const o = {}; for (const k in f) o[k] = valor(f[k]); return o; }
function umValor(x) {
  if (x === null || x === undefined) return { nullValue: null };
  if (x instanceof Date) return { timestampValue: x.toISOString() };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(umValor) } };
  if (typeof x === "boolean") return { booleanValue: x };
  if (typeof x === "number") return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === "object") return { mapValue: { fields: para(x) } };
  return { stringValue: String(x) };
}
function para(o) { const f = {}; for (const k in o) f[k] = umValor(o[k]); return f; }
function escapa(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
