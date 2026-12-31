import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const URL0 = "http://127.0.0.1:8765/", OUT = process.argv[2] || "/tmp";
const b = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args });
const tok = JSON.stringify({ sub: "u1", email: "ana@exemplo.com", email_verified: true, name: "Ana Teste" });
const nuvem = async () => { const r = await fetch("http://127.0.0.1:8080/v1/projects/demo-ganba/databases/(default)/documents/usuarios/" + encodeURIComponent(uid) + "/progresso", { headers: { Authorization: "Bearer owner" } }); const j = await r.json(); const o = {}; for (const d of j.documents || []) { const f = d.fields; o[d.name.split("/").pop()] = f.json.stringValue; } return o; };
let uid = null, ok = 0, ruim = 0; const t = (n, c) => { c ? ok++ : ruim++; console.log(c ? "ok  " : "FALHOU", n); };
const espera = ms => new Promise(r => setTimeout(r, ms));
async function aparelho(nome) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 }); await c.addInitScript(() => { if (!localStorage.getItem("central-estudos:tut")) localStorage.setItem("central-estudos:tut", JSON.stringify({ b: 1 })); }); const p = await c.newPage(); p.on("pageerror", e => console.log(nome, "erro:", e.message)); p.on("dialog", d => d.accept()); await p.goto(URL0); await p.waitForTimeout(1500); return p; }
const v1 = p => p.evaluate(() => JSON.parse(localStorage.getItem("central-estudos:v1") || "{}"));
const est = p => p.evaluate(() => JSON.parse(localStorage.getItem("central-estudos:conta") || "{}"));
async function login(p) { await p.evaluate(t => window.GanbaConta.tokenGoogle(t), tok); }

// A: aparelho com progresso
const A = await aparelho("A");
t("sem config ligada o login aparece", await A.evaluate(() => window.GanbaConta && window.GanbaConta.ligado));
await A.evaluate(() => { localStorage.setItem("central-estudos:v1", JSON.stringify({ versao: 1, progresso: {}, tentativas: [{ id: "t1" }], erros: [{ id: "e1" }], estudos: [{ id: "s1", data: "2026-12-30" }] })); localStorage.setItem("central-estudos:revisao", "15"); });
await A.reload(); await A.waitForTimeout(1200);
await A.click("#gxeng"); await A.waitForTimeout(600); await A.screenshot({ path: OUT + "/conta-1-entrar.png" });
await A.keyboard.press("Escape");
await login(A); await A.waitForTimeout(4000);
uid = (await est(A)).uid; t("A entrou e guardou o uid", !!uid);
let n = await nuvem(); t("progresso de A subiu no 1º login", n["tentativas.0"] && JSON.parse(n["tentativas.0"]).length === 1 && JSON.parse(n["preferencias.0"]).revisao === "15");
await A.click("#gxeng"); await A.waitForTimeout(600); await A.screenshot({ path: OUT + "/conta-2-conectado.png" }); await A.keyboard.press("Escape");

// B: aparelho novo, vazio
const B = await aparelho("B");
await Promise.all([B.waitForNavigation({ timeout: 15000 }).catch(() => null), login(B)]); await B.waitForTimeout(2500);
let vb = await v1(B); t("B vazio recebeu o progresso da conta", (vb.tentativas || []).length === 1 && await B.evaluate(() => localStorage.getItem("central-estudos:revisao")) === "15");

// B estuda: sobe sozinho em 5 s
await B.evaluate(() => { const d = JSON.parse(localStorage.getItem("central-estudos:v1")); d.tentativas.push({ id: "t2" }); localStorage.setItem("central-estudos:v1", JSON.stringify(d)); });
await B.waitForTimeout(8000); n = await nuvem(); t("mudança de B subiu sozinha", JSON.parse(n["tentativas.0"]).length === 2);

// A abre de novo: traz a mudança de B
await Promise.all([A.waitForNavigation({ timeout: 15000 }).catch(() => null), A.evaluate(() => window.GanbaConta.sincroniza())]); await A.waitForTimeout(2500);
t("A trouxe a tentativa de B", (await v1(A)).tentativas.length === 2 && (await v1(A)).erros.length === 1);

// briga: os dois mudam o caderno de erros sem sincronizar
await A.evaluate(() => { const d = JSON.parse(localStorage.getItem("central-estudos:v1")); d.erros.push({ id: "eA" }); localStorage.setItem("central-estudos:v1", JSON.stringify(d)); });
await A.waitForTimeout(8000);
await B.evaluate(() => { const d = JSON.parse(localStorage.getItem("central-estudos:v1")); d.erros.push({ id: "eB" }); localStorage.setItem("central-estudos:v1", JSON.stringify(d)); });
await B.waitForTimeout(7000);
const abriu = await B.evaluate(() => !!document.getElementById("gbesc")?.open); t("B pergunta qual guardar quando os dois mudaram", abriu);
if (abriu) { await B.screenshot({ path: OUT + "/conta-3-escolher.png" }); await B.click('#gbesc [data-q="aparelho"]'); await B.waitForTimeout(3000); }
n = await nuvem(); t("escolha 'deste aparelho' gravou o erro de B", JSON.parse(n["erros.0"]).map(x => x.id).join() === "e1,eB");

// parte grande: vira pedaços
await B.evaluate(() => { const d = JSON.parse(localStorage.getItem("central-estudos:v1")); d.grifos = Array.from({ length: 4000 }, (_, i) => ({ id: "g" + i, c: "NC01", p: [{ s: 1, b: 0, o: 0, t: "x".repeat(150) }], n: "" })); localStorage.setItem("central-estudos:v1", JSON.stringify(d)); });
await B.waitForTimeout(9000); n = await nuvem(); t("grifos grandes viraram 3 pedaços", !!n["grifos.0"] && !!n["grifos.1"] && !!n["grifos.2"] && !n["grifos.3"]);
await Promise.all([A.waitForNavigation({ timeout: 15000 }).catch(() => null), A.evaluate(() => window.GanbaConta.sincroniza())]); await A.waitForTimeout(2500);
t("A juntou os pedaços certinho", (await v1(A)).grifos?.length === 4000);

// sair e apagar
await A.evaluate(() => window.GanbaConta.sair()); await A.waitForTimeout(1500);
t("sair mantém o progresso no aparelho", (await v1(A)).tentativas.length === 2 && !(await est(A)).uid);
await B.evaluate(() => window.GanbaConta.apagarConta()); await B.waitForTimeout(4000);
n = await nuvem(); t("apagar conta limpa o banco", Object.keys(n).length === 0);
const perfil = await fetch("http://127.0.0.1:8080/v1/projects/demo-ganba/databases/(default)/documents/usuarios/" + uid, { headers: { Authorization: "Bearer owner" } }); t("perfil apagado", perfil.status === 404);
console.log(`\n${ok} certos, ${ruim} errados`); await b.close();
