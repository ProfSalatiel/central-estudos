/* ---------- extras do Ganbá (30/12, ideias de 28/12 aprovadas por ele) ----------
   Mesmo código na Central e no site. GX.init(cfg) liga; GX.depois() roda depois de cada render.
   cfg: pre (prefixo das chaves no aparelho), inicio (nome da aba Início), view() (aba aberta), jogando() (quiz ou flashcards na tela),
        botao (elemento antes do qual entra a engrenagem), render(), dados ("conta" na Central, "aparelho" no site).
   1. Tutorial: boas-vindas em 5 passos na primeira vez e uma dica no alto de cada aba na primeira visita (chave tut).
   2. Engrenagem no topo: esconder cartões da aba aberta e abas do Mais (chave esconde), datas comemorativas, modo dourado, rever o tutorial.
   3. Modo dourado: conquista grande (GX.ouro.ganha) deixa o app dourado por 24 horas; depois disso fica um botão para ligar e desligar quando quiser (chaves ouro, ouro-ate, ouro-ganho).
   4. Expansão de domínio: GX.expansao() abre o vazio roxo na tela toda; vem com o Teimoso Soberano (desenho nosso, sem nada de anime).
   5. Datas comemorativas: GX.temaHoje() diz o tema do dia; decoração no rio do topo e uma faixa no Início (chaves temas = "0" desliga, tema-fecha = faixa fechada). Teste: ?tema=halloween no endereço. */
const GX=(()=>{
  let C=null;const el=(h)=>{const t=document.createElement("template");t.innerHTML=h.trim();return t.content.firstChild};
  const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(C.pre+k);if(v===null)localStorage.removeItem(C.pre+k);else localStorage.setItem(C.pre+k,v)}catch(e){return null}};
  const lj=(k,d)=>{try{return JSON.parse(ls(k)||"null")??d}catch(e){return d}};
  const sj=(k,v)=>ls(k,JSON.stringify(v));
  const xe=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const leve=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
  const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ENG='<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.3 2.7-.8.6 2.8 2.7.9-.6 2.7L21.5 12l-2.5 1.6.6 2.7-2.7.9-.6 2.8-2.7-.8L12 21.5l-1.6-2.3-2.7.8-.6-2.8-2.7-.9.6-2.7L2.5 12 5 10.4l-.6-2.7 2.7-.9.6-2.8 2.7.8z"/>';

  /* ---------- 1. tutorial ---------- */
  const PASSOS=()=>[
    ["Bem-vindo ao Ganbá","Aqui você estuda para concurso remando até a posse. O texugo anda no rio a cada dia de estudo e comemora com você."],
    ["Estudo de hoje",C.dados==="conta"?"No Início fica o que estudar hoje. Leia a ficha e toque em Feito quando terminar cada parte.":"Crie seu cronograma automático no Início. Depois, cada dia mostra o que estudar: leia a ficha e toque em Feito."],
    ["Quizzes e Revanche","Depois da ficha, faça o quiz. O que você errar volta na Revanche até você acertar, e as matérias voltam nas Revisões no dia certo."],
    ["Conquistas","Cada acerto vale ponto. Suba de nível em cada matéria, ganhe medalhas e insígnias. Para ver tudo, toque no texugo redondo do topo, ao lado da engrenagem. Tem medalha secreta."],
    ["Do seu jeito","Na engrenagem do topo você troca o tema (claro, escuro ou automático), esconde o que não usa e pode rever este tutorial quando quiser."]];
  const DICAS={
    materiais:"Cada matéria tem ficha, mapa, quiz e flashcards. Comece pela ficha e faça o quiz em seguida.",
    quizzes:"Escolha o concurso e o quiz. No modo estudo a correção aparece a cada questão; no modo prova, só no fim.",
    revisoes:"As matérias voltam aqui no dia certo. Quanto melhor o acerto no quiz, mais tempo até a próxima revisão.",
    erros:"Todo erro dos quizzes fica guardado aqui. Refaça até acertar: é a sua Revanche.",
    desempenho:"Seu acerto por matéria, a ficha de personagem e a árvore de habilidades. Tudo sai dos seus quizzes.",
    conquistas:"Níveis por matéria, medalhas, insígnias e os títulos Teimoso Supremo e Teimoso Soberano. Algumas medalhas são secretas.",
    texugo:"Aqui fica tudo do seu texugo: a ficha de personagem, as conquistas e os seus números. Use os botões logo abaixo para pular de uma parte para outra.",
    taf:"Registre aqui seus treinos do teste físico e acompanhe a evolução.",
    backup:"",cronograma:"Aqui ficam todos os dias do seu cronograma. Toque num dia para mudar o que estudar.",
    prazos:"Inscrições, pagamentos e provas, em ordem de data."};
  const tut=()=>lj("tut",{v:[]});
  /* caminho no menu com setinha dourada (pedido dele, 31/12): "Mais, Conquistas" vira "Mais ➜ Conquistas" */
  const SETA='<svg class="gxseta" viewBox="0 0 20 12" role="img" aria-label="depois"><path d="M1 6h15M11 1.5L16.5 6 11 10.5"/></svg>';
  const seta=t=>t.replace(/Mais, ([A-ZÁÉÍÓÚ][a-záéíóúãõç]+)/g,(_,x)=>`<b class="gxcam">Mais ${SETA} ${x}</b>`);
  function boasVindas(i=0){
    const P=PASSOS(),[t,x]=P[i];let d=document.getElementById("gxtut");
    if(!d){d=el(`<dialog id="gxtut" class="gxtut" aria-labelledby="gxtt"></dialog>`);document.body.append(d);d.addEventListener("cancel",e=>{e.preventDefault();fimTut()})}
    d.innerHTML=`<div class="gxtx">${i===0?`<span class="gxtxu" aria-hidden="true">${C.texugo?C.texugo():""}</span>`:`<span class="gxnum" aria-hidden="true">${i+1}</span>`}</div><h2 id="gxtt">${xe(t)}</h2><p>${seta(xe(x))}</p><div class="gxpts" aria-hidden="true">${P.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div><p class="sr">Passo ${i+1} de ${P.length}</p><div class="gxbt"><button type="button" class="btn" data-gxt="fim">${i<P.length-1?"Pular":"Fechar"}</button><button type="button" class="btn main" data-gxt="${i<P.length-1?i+1:"fim"}">${i<P.length-1?"Próximo":"Começar"}</button></div>`;
    d.querySelectorAll("[data-gxt]").forEach(b=>b.onclick=()=>b.dataset.gxt==="fim"?fimTut():boasVindas(+b.dataset.gxt));
    if(!d.open)d.showModal();d.querySelector(".btn.main").focus();
  }
  function fimTut(){const d=document.getElementById("gxtut");if(d?.open)d.close();const t=tut();t.b=1;sj("tut",t);depois()}
  function dica(v,app){
    const t=tut(),txt=v===C.backup?C.dicaBackup:DICAS[v];
    app.querySelector(".gxdica")?.remove();
    if(!t.b||!txt||t.v.includes(v))return;
    const d=el(`<div class="gxdica" role="note"><span class="gxdi" aria-hidden="true">${ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>')}</span><p>${xe(txt)}</p><button type="button" class="btn sm" data-gxd="${xe(v)}">Entendi</button></div>`);
    d.querySelector("button").onclick=()=>{const t=tut();t.v.push(v);sj("tut",t);d.remove()};
    app.prepend(d);
  }

  /* ---------- 2. engrenagem ---------- */
  const esc_=()=>new Set(lj("esconde",[]));
  const nomeCard0=e=>e.dataset.gxn||(e.classList.contains("ani")?"Texugo e dias seguidos":e.classList.contains("perto")?"Conquista mais perto":(()=>{const h=e.querySelector("h2,summary h3,summary b,h3,b");if(!h)return"";const c=h.cloneNode(true);c.querySelectorAll(".nc,small,span:not(:first-child)").forEach(x=>x.remove());return c.textContent})().replace(/\s+\d+ de \d+$/,"").trim().slice(0,60));
  const nomeCard=e=>{const n=nomeCard0(e);return/^\d+$/.test(n)?"Contagem até a prova":n};
  const chaveCard=(v,e)=>v+"|"+nomeCard(e).replace(/[\d:]+.*$/,"").trim();
  const cards=app=>[...app.children].filter(e=>!e.classList.contains("montop")&&!e.classList.contains("gxdica")&&!e.classList.contains("gxfaixa")&&!e.classList.contains("palco")&&!e.classList.contains("mtfixo")&&e.tagName!=="SCRIPT"&&nomeCard(e));
  function aplicaEsconde(v,app){const s=esc_();for(const e of cards(app))e.classList.toggle("gxoff",s.has(chaveCard(v,e)));
    document.querySelectorAll("#nlista li").forEach(li=>{const a=li.querySelector("[data-v],a"),k=a&&("aba|"+(a.dataset.v||a.getAttribute("href").slice(1)));li.classList.toggle("gxoff",!!k&&s.has(k))})}
  const ABAS_FIXAS=new Set(["sobre","backup"]);
  /* ordem dos cartões do Início (31/12, pedido dele): arrastar pelos risquinhos no menu da engrenagem; chave ordem = lista de chaves */
  function aplicaOrdem(v,app){
    if(v!==C.inicio)return;const o=lj("ordem",[]);if(!o.length)return;
    const cs=cards(app);if(cs.length<2)return;const pos=new Map(o.map((k,i)=>[k,i]));
    const ord=cs.map((e,i)=>({e,i,k:pos.has(chaveCard(v,e))?pos.get(chaveCard(v,e)):999+i})).sort((x,y)=>x.k-y.k||x.i-y.i).map(x=>x.e);
    if(ord.every((e,i)=>e===cs[i]))return;
    const ref=cs[0].previousSibling;let at=ref;for(const e of ord){at?at.after(e):app.prepend(e);at=e}
  }
  /* ícone de cada cartão, pelo nome */
  const ICN=[[/texugo/i,'<circle cx="12" cy="10" r="6"/><path d="M8 18c2 2 6 2 8 0"/>'],[/conquista|medalha/i,'<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>'],[/revis/i,'<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/>'],[/revanche|erro/i,'<path d="M5 19L19 5M5 5l14 14"/><path d="M4 16l4 4M16 4l4 4"/>'],[/taf/i,'<circle cx="12" cy="5" r="2"/><path d="M10 9l-3 6M14 9l2 4 3 1M10 15l-2 6M12 13l3 8"/>'],[/desempenho/i,'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],[/prazo|prova|contagem/i,'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'],[/relâmpago|treino/i,'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],[/miss/i,'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'],[/cronograma/i,'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 11h3M8 15h6"/>'],[/estudo de hoje|hoje/i,'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],[/arco/i,'<path d="M3 20a9 9 0 0 1 18 0"/><path d="M12 11V4"/>']];
  const icDe=t=>{for(const[r,d]of ICN)if(r.test(t))return d;return'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10h8M8 14h5"/>'};
  /* tema claro/escuro/automático (31/12, pedido dele: sai do cabeçalho e fica no topo da engrenagem); chave tema = light, dark ou vazia */
  const TEMAS_COR=[["light","Claro",'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'],["dark","Escuro",'<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4 8.2 8.2 0 1 0 20 14.6z"/>'],["","Auto",'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" class="ch"/>']];
  /* selos dos cartões do Visual (31/12, opção B escolhida por ele): moeda com estrela e brilhos */
  const SELO_OURO='<path d="M12 4.6l2.2 4.5 5 .7-3.6 3.5.9 5L12 15.9l-4.5 2.4.9-5-3.6-3.5 5-.7z"/>';
  const SELO_DATAS='<path d="M10.5 5.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z"/><path class="b2" d="M17 3.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z"/><circle class="b3" cx="6.2" cy="6" r="1.3"/>';
  const corTema=()=>{const v=ls("tema");return v==="light"||v==="dark"?v:""};
  function corAplica(v){const h=document.documentElement;if(v)h.dataset.theme=v;else delete h.dataset.theme}
  const gxAb=new Set();
  function folha(){
    let d=document.getElementById("gxeng-f");
    if(!d){d=el(`<dialog id="gxeng-f" class="gxeng-f" aria-labelledby="gxet"></dialog>`);document.body.append(d);d.addEventListener("click",e=>{if(e.target===d)d.close()})}
    const v=C.view(),app=C.app(),s=esc_(),cs=cards(app),vist=new Set(),ini=v===C.inicio,nomeAba=document.querySelector(`#nav [data-v="${v}"],#nav a[href="#${v}"]`)?.textContent?.trim()||"esta aba";
    const linha=(k,t,on,arr)=>`<li class="gxit" data-gxk="${xe(k)}">${arr?`<button type="button" class="gxarr" aria-label="Mudar a ordem de ${xe(t)}: arraste, ou use as setas do teclado"><i></i><i></i><i></i></button>`:""}<span class="gxic" aria-hidden="true">${ic(icDe(t))}</span><span class="gxnm">${xe(t)}</span><label class="gxsw2"><input type="checkbox" role="switch" data-gxk="${xe(k)}" ${on?"checked":""} aria-label="Mostrar ${xe(t)}"><i aria-hidden="true"></i></label></li>`;
    const lc=cs.map(e=>{const k=chaveCard(v,e);if(vist.has(k))return"";vist.add(k);return linha(k,nomeCard(e),!s.has(k),ini)}).join("");
    const abas=[...document.querySelectorAll("#nlista li")].map(li=>{const a=li.querySelector("[data-v],a");if(!a)return"";const id=a.dataset.v||a.getAttribute("href").slice(1);if(ABAS_FIXAS.has(id))return"";const t=(a.querySelector(".nl")||a).textContent.trim();return linha("aba|"+id,t,!s.has("aba|"+id),false)}).join("");
    /* grupos que recolhem com setinha e mostram quantos aparecem (01/01, ele: "Pôr no ar") */
    const grupo=(k,t,h)=>{const n=(h.match(/role="switch"/g)||[]).length,on=(h.match(/role="switch"[^>]*checked/g)||[]).length;return`<details class="gxgr" data-gxg="${k}" ${gxAb.has(k)?"open":""}><summary><h3>${t}</h3><em class="gxpill">${on} de ${n} aparecendo</em><svg class="chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5"/></svg></summary>${h}</details>`};
    const o=ouro(),tem=temaHoje(),temOn=ls("temas")!=="0",temOrd=lj("ordem",[]).length;
    const cad=ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
    d.innerHTML=`<div class="gxal" aria-hidden="true"></div><div class="gxcab"><span class="gxtxc" aria-hidden="true">${C.texugo?C.texugo(true):""}</span><div><h2 id="gxet">Do seu jeito</h2><p>O que você não usa some. Nada é apagado.</p></div><button type="button" class="gxx" aria-label="Fechar" data-gxe="x">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
      <h3>Aparência</h3><div class="gxtm" role="group" aria-label="Tema">${TEMAS_COR.map(([k,n,d])=>`<button type="button" data-gxe="cor" data-cor="${k}" aria-pressed="${corTema()===k}">${ic(d)}<b>${n}</b></button>`).join("")}</div>
      <div class="gxvis">
        <button type="button" class="gxvb ouro ${o.on?"on":""}" data-gxe="ouro" ${o.ganho?`aria-pressed="${o.on}"`:'aria-disabled="true"'}><span class="gxvt"><i class="gxselo" aria-hidden="true">${ic(SELO_OURO)}${o.ganho?"":`<span class="gxcad">${cad}</span>`}</i><em class="gxpill">${o.ganho?(o.on?"Ligado":"Desligado"):"Bloqueado"}</em></span><b>Modo dourado</b><small>${o.ganho?(o.on?"Toque para desligar":"Toque para ligar"):"Sai na primeira conquista grande"}</small></button>
        <button type="button" class="gxvb roxo ${temOn?"on":""}" data-gxe="temas" aria-pressed="${temOn}"><span class="gxvt"><i class="gxselo" aria-hidden="true">${ic(SELO_DATAS)}</i><em class="gxpill">${temOn?"Ligado":"Desligado"}</em></span><b>Datas comemorativas</b><small>${temOn?(tem?"Agora: "+xe(tem.n):"Ligadas"):"Toque para ligar"}</small></button></div>
      ${lc?grupo("lc",ini?"No Início":"Em "+xe(nomeAba),`<ul class="gxlista" id="gxlc">${lc}</ul>${ini?`<p class="gxnota">Segure e arraste pelos risquinhos para mudar a ordem dos cartões no Início.</p>`:""}`):""}
      ${abas?grupo("abas","Menu Mais",`<ul class="gxlista">${abas}</ul>`):""}
      ${s.size||temOrd?`<p class="gxlinks">${s.size?`<button type="button" data-gxe="tudo">Mostrar tudo de novo</button>`:""}${temOrd?`<button type="button" data-gxe="ordem">Ordem original do Início</button>`:""}</p>`:""}
      <div class="gxbt"><button type="button" class="btn gxbl" data-gxe="tut">Rever o tutorial</button><button type="button" class="btn gxbo" data-gxe="x">Pronto</button></div>`;
    d.querySelectorAll("input[data-gxk]").forEach(i=>i.onchange=()=>{const k=i.dataset.gxk,s=esc_();i.checked?s.delete(k):s.add(k);sj("esconde",[...s]);depois();
      const g=i.closest(".gxgr"),p=g&&g.querySelector(":scope>summary .gxpill");if(p){const l=g.querySelectorAll('input[role="switch"]');p.textContent=[...l].filter(x=>x.checked).length+" de "+l.length+" aparecendo"}});
    d.querySelectorAll("details.gxgr[data-gxg]").forEach(g=>g.ontoggle=()=>{g.open?gxAb.add(g.dataset.gxg):gxAb.delete(g.dataset.gxg)});
    d.querySelectorAll("[data-gxe]").forEach(b=>b.onclick=()=>{const a=b.dataset.gxe;if(a==="x")return d.close();
      if(a==="cor"){const v=b.dataset.cor;ls("tema",v||null);corAplica(v);return folha()}
      if(a==="ouro"){if(!ouro().ganho)return;ouroLiga(!ouro().on);C.render();return folha()}
      if(a==="temas"){ls("temas",ls("temas")==="0"?null:"0");depois();return folha()}
      if(a==="tudo"){ls("esconde",null);depois();return folha()}
      if(a==="ordem"){ls("ordem",null);C.render();return folha()}
      if(a==="tut"){ls("tut",null);d.close();boasVindas(0)}});
    if(ini)arrasta(d.querySelector("#gxlc"));
    if(!d.open)d.showModal();
  }
  function salvaOrdem(ul){sj("ordem",[...ul.children].map(li=>li.dataset.gxk));C.render()}
  function arrasta(ul){
    if(!ul)return;
    ul.querySelectorAll(".gxarr").forEach(h=>{
      h.onkeydown=e=>{const li=h.closest("li");if(e.key==="ArrowUp"&&li.previousElementSibling){li.previousElementSibling.before(li);h.focus();salvaOrdem(ul);e.preventDefault()}else if(e.key==="ArrowDown"&&li.nextElementSibling){li.nextElementSibling.after(li);h.focus();salvaOrdem(ul);e.preventDefault()}};
      h.onpointerdown=e=>{e.preventDefault();const li=h.closest("li");li.classList.add("gxpega");let mudou=false;
        /* escuta no documento: ao mover o item na lista, o navegador solta a captura do dedo */
        const mv=ev=>{ev.preventDefault();const irm=[...ul.children].filter(x=>x!==li);for(const x of irm){const r=x.getBoundingClientRect();if(ev.clientY>r.top&&ev.clientY<r.bottom){const antes=ev.clientY<r.top+r.height/2,l=[...ul.children],idx=l.indexOf(li),ix=l.indexOf(x);if(antes&&ix<idx){x.before(li);mudou=true}else if(!antes&&ix>idx){x.after(li);mudou=true}break}}};
        const fim=()=>{document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",fim);document.removeEventListener("pointercancel",fim);li.classList.remove("gxpega");if(mudou)salvaOrdem(ul)};
        document.addEventListener("pointermove",mv,{passive:false});document.addEventListener("pointerup",fim);document.addEventListener("pointercancel",fim)}})
  }

  /* ---------- 3. modo dourado ---------- */
  const DIA=864e5;
  function ouro(){const p=ls("ouro"),ate=+ls("ouro-ate")||0,ganho=ls("ouro-ganho")==="1";return{ganho,on:ganho&&(p==="1"||p!=="0"&&Date.now()<ate),ate}}
  function ouroPinta(){const o=ouro();document.documentElement.classList.toggle("gxouro",o.on)}
  function ouroLiga(on){ls("ouro",on?"1":"0");if(!on)ls("ouro-ate",null);ouroPinta()}
  function ouroGanha(){ls("ouro-ganho","1");ls("ouro-ate",String(Date.now()+DIA));ls("ouro",null);ouroPinta()}

  /* ---------- 4. expansão de domínio (vazio roxo) ---------- */
  /* arte (31/12, pedido dele: melhorar): o texugo Soberano no centro abre o domínio com a mão; a mandala dele cresce e o vazio roxo toma a tela */
  function expansao(sub="Vazio roxo",depoisDe){
    document.getElementById("gxexp")?.remove();
    const st=Array.from({length:80},()=>`<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(Math.random()*100).toFixed(1)}%;--d:${(Math.random()*2).toFixed(2)}s;--s:${(1+Math.random()*2.4).toFixed(1)}px"></i>`).join("");
    const art=C.soberano?C.soberano():"";
    const o=el(`<div id="gxexp" class="gxexp${leve()?" leve":""}" role="status" aria-live="polite"><div class="gxv">${st}<svg class="gxan" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" class="a0"/><circle r="92" class="a1"/><circle r="74" class="a2"/><circle r="56" class="a3"/><path class="a4" d="M0-86L10-10 86 0 10 10 0 86-10 10-86 0-10-10z"/><g class="a6">${Array.from({length:12},(_,i)=>`<path d="M0-62l3-8h-6z" transform="rotate(${i*30})"/>`).join("")}</g></svg><div class="gxsob">${art}</div><div class="gxet"><b>Expansão de domínio</b><span>${xe(sub)}</span></div></div></div>`);
    document.body.append(o);let f=false;const fim=()=>{if(f)return;f=true;o.classList.add("sai");setTimeout(()=>o.remove(),600);if(depoisDe)depoisDe()};o.onclick=fim;setTimeout(fim,leve()?1800:3600);
  }
  /* modo domínio no Treino (31/12, escolha dele): quem é Teimoso Soberano pode fazer o Treino dentro do vazio roxo, sem distração.
     Botão "Território Soberano" (nome dele) no cartão do Treino; liga a classe gxdom no html durante o quiz e desliga sozinho quando o quiz sai da tela. */
  let dom=false;
  const domBotao=(gid,tem)=>{try{if(!C||!C.soberanoOk())return""}catch(e){return""}return`<button type="button" class="btn gxdomb" data-gxdom="${xe(gid)}|${tem?"cont":"novo"}">${ic('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>')}<span>Território Soberano<small>${tem?"Continuar o Treino no vazio roxo, sem distração":"Treino no vazio roxo, sem distração"}</small></span></button>`};
  function domLiga(on){dom=on;document.documentElement.classList.toggle("gxdom",on);let f=document.getElementById("gxdomf");
    if(on&&!f){f=el(`<div id="gxdomf" aria-hidden="true">${Array.from({length:60},()=>`<i style="left:${(Math.random()*100).toFixed(1)}%;top:${(Math.random()*100).toFixed(1)}%;--d:${(Math.random()*3).toFixed(2)}s;--s:${(1+Math.random()*1.8).toFixed(1)}px"></i>`).join("")}<svg viewBox="-100 -100 200 200"><circle r="92"/><circle r="70"/><path d="M0-86L10-10 86 0 10 10 0 86-10 10-86 0-10-10z"/></svg></div>`);document.body.prepend(f)}
    if(!on)f?.remove()}
  /* ---------- 5. datas comemorativas ---------- */
  const pascoa=a=>{const b=a%19,c=Math.floor(a/100),d=a%100,e=Math.floor(c/4),f=c%4,g=Math.floor((c+8)/25),h=Math.floor((c-g+1)/3),i=(19*b+c-e-h+15)%30,k=Math.floor(d/4),l=d%4,m=(32+2*f+2*k-i-l)%7,n=Math.floor((b+11*i+22*m)/451),mes=Math.floor((i+m-7*n+114)/31),dia=(i+m-7*n+114)%31+1;return new Date(a,mes-1,dia)};
  const md=d=>String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const soma=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
  const TEMAS={
    "ano-novo":{n:"Ano Novo",f:"Feliz Ano Novo! Que este seja o ano da posse."},
    carnaval:{n:"Carnaval",f:"Bom Carnaval! Na Quarta de Cinzas a gente volta a remar."},
    pascoa:{n:"Páscoa",f:"Feliz Páscoa! Bom feriado e bons estudos."},
    junina:{n:"Festa junina",f:"Arraiá do Ganbá! Primeiro o estudo, depois o forró."},
    estudante:{n:"Dia do Estudante",f:"Feliz Dia do Estudante! Hoje o texugo estuda com você."},
    cirio:{n:"Círio de Nazaré",f:"Tempo de Círio. Fé e força na caminhada até a posse."},
    professor:{n:"Dia do Professor",f:"Feliz Dia do Professor! Obrigado a quem ensina."},
    halloween:{n:"Halloween",f:"Feliz Halloween! Assustador mesmo é a banca, e você está pronto."},
    natal:{n:"Natal",f:"Feliz Natal! Descanse com quem você ama."}};
  function temaDe(d){
    const a=d.getFullYear(),m=md(d),p=pascoa(a),ent=(i,f)=>d>=new Date(i.getFullYear(),i.getMonth(),i.getDate())&&d<soma(f,1);
    if(m>="12-30"||m<="01-02")return"ano-novo";
    if(ent(soma(p,-50),soma(p,-46)))return"carnaval";
    if(ent(soma(p,-2),p))return"pascoa";
    if(m>="06-01"&&m<="06-30")return"junina";
    if(m==="08-11")return"estudante";
    const o1=new Date(a,9,1),dom=soma(o1,(7-o1.getDay())%7+7);if(ent(soma(dom,-1),dom))return"cirio";
    if(m==="10-15")return"professor";
    if(m>="10-25"&&m<="10-31")return"halloween";
    if(m>="12-20"&&m<="12-26")return"natal";
    return null;
  }
  function temaHoje(){
    let id=null;try{id=new URLSearchParams(location.search).get("tema")}catch(e){}
    if(!id||!TEMAS[id])id=temaDe(new Date());
    return id?{id,...TEMAS[id]}:null;
  }
  const r=n=>(Math.round(n*10)/10);
  /* peças da decoração: x em %, y em px a partir do céu do rio (negativo = mais alto) */
  const PECA={
    fogos:(c)=>`<svg viewBox="-20 -20 40 40" class="gxfg">${Array.from({length:12},(_,i)=>{const a=i*30*Math.PI/180;return`<path d="M${r(Math.cos(a)*5)} ${r(Math.sin(a)*5)}L${r(Math.cos(a)*16)} ${r(Math.sin(a)*16)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${r(Math.cos(a)*18.5)}" cy="${r(Math.sin(a)*18.5)}" r="1.6" fill="${c}"/>`}).join("")}<circle r="2.4" fill="#fff"/></svg>`,
    abobora:`<svg viewBox="0 0 40 36"><path d="M20 7c1-4 4-6 7-6" fill="none" stroke="#3F6B2A" stroke-width="3" stroke-linecap="round"/><ellipse cx="13" cy="21" rx="11" ry="13" fill="#E06A16"/><ellipse cx="27" cy="21" rx="11" ry="13" fill="#E06A16"/><ellipse cx="20" cy="21" rx="9" ry="14" fill="#F5862A"/><path d="M12 17l5 3-5 2zM28 17l-5 3 5 2z" fill="#3A1600"/><path d="M11 26q9 7 18 0l-3 1-2-2-2 2-2-2-2 2-2-2-2 2z" fill="#3A1600"/></svg>`,
    morcego:`<svg viewBox="0 0 40 18"><path d="M20 6c-2-3-4-3-5 0-4-4-9-5-15-2 5 1 7 5 7 9 2-2 5-2 7 0 1-2 3-3 6-3s5 1 6 3c2-2 5-2 7 0 0-4 2-8 7-9-6-3-11-2-15 2-1-3-3-3-5 0z" fill="#1A1020"/></svg>`,
    ovo:(a,b)=>`<svg viewBox="0 0 24 30"><path d="M12 1C5 1 1 12 1 19a11 11 0 0 0 22 0C23 12 19 1 12 1z" fill="${a}"/><path d="M2 16l4-3 4 3 4-3 4 3 4-3" fill="none" stroke="${b}" stroke-width="2.4"/><circle cx="8" cy="23" r="1.8" fill="${b}"/><circle cx="16" cy="23" r="1.8" fill="${b}"/></svg>`,
    capelo:`<svg viewBox="0 0 40 30"><path d="M20 2L39 10 20 18 1 10z" fill="#2B1932"/><path d="M9 13v8c0 3 5 5 11 5s11-2 11-5v-8l-11 5z" fill="#4C215D"/><path d="M33 11v10" stroke="#FFC94D" stroke-width="2"/><circle cx="33" cy="23" r="2.4" fill="#FFC94D"/></svg>`,
    estrela:`<svg viewBox="0 0 24 24"><path d="M12 1l3 7.5 8 .7-6 5.3 1.8 8L12 18.3 5.2 22.5 7 14.5 1 9.2l8-.7z" fill="#FFC94D"/></svg>`,
    flor:(c)=>`<svg viewBox="0 0 24 24"><g fill="${c}">${[0,72,144,216,288].map(a=>`<ellipse cx="12" cy="6" rx="4" ry="6" transform="rotate(${a} 12 12)"/>`).join("")}</g><circle cx="12" cy="12" r="3.4" fill="#FFC94D"/></svg>`,
    arvore:`<svg viewBox="0 0 30 40"><path d="M15 2L27 30H3z" fill="#2E7D4F"/><path d="M15 2l7 16H8z" fill="#3E9A62"/><rect x="12" y="30" width="6" height="8" fill="#6B3F22"/><circle cx="11" cy="20" r="2" fill="#FFC94D"/><circle cx="19" cy="25" r="2" fill="#E0463A"/><circle cx="15" cy="14" r="1.8" fill="#6FA8DC"/><path d="M15 0l1.3 2.6 2.7.2-2 1.8.6 2.7L15 5.9l-2.6 1.4.6-2.7-2-1.8 2.7-.2z" fill="#FFE3A3"/></svg>`};
  const CORES=["#FFC94D","#B45CFF","#6FA8DC","#E0463A","#3E9A62","#F5862A","#F2F6FB"];
  function fio(tipo){/* fileira no alto do céu: bandeirinhas, luzes, serpentina */
    const n=14;let s="";for(let i=0;i<n;i++){const x=i*100/n+100/n/2,c=CORES[i%CORES.length];
      if(tipo==="band")s+=`<path d="M${r(x-3.2)} ${r(4+Math.sin(i/n*Math.PI)*8)}l3.2 10 3.2-10z" fill="${c}"/>`;
      else if(tipo==="luz")s+=`<g class="gxpisca" style="--d:${(i%3)*.5}s"><rect x="${r(x-.6)}" y="${r(3+Math.sin(i/n*Math.PI)*8)}" width="1.2" height="2.4" fill="#2B1932"/><ellipse cx="${r(x)}" cy="${r(8+Math.sin(i/n*Math.PI)*8)}" rx="1.6" ry="3" fill="${c}"/></g>`;}
    return`<svg class="gxfio" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4Q50 24 100 4" fill="none" stroke="#2B1932" stroke-width=".5" vector-effect="non-scaling-stroke"/>${s}</svg>`;
  }
  function chuva(cls,n,cor){return Array.from({length:n},(_,i)=>`<i class="${cls}" style="left:${r(Math.random()*100)}%;--y:${r(Math.random()*70)}%;--d:${r(Math.random()*6)}s;--t:${r(5+Math.random()*4)}s;background:${cor?cor(i):CORES[i%CORES.length]}"></i>`).join("")}
  function decoracao(id){
    const p=(x,y,w,svg,cl="",v="ceu")=>`<span class="gxp ${cl}" style="left:${x}%;top:calc(var(--${v}) + ${y}px);width:${w}px">${svg}</span>`,c=(x,y,w,svg)=>p(x,y,w,svg,"","chao");
    switch(id){
      case"ano-novo":return p(10,2,34,PECA.fogos("var(--c1)"),"gxboom")+p(40,10,28,PECA.fogos("var(--c2)"),"gxboom b2")+p(88,2,34,PECA.fogos("var(--c3)"),"gxboom b3")+p(64,16,24,PECA.fogos("var(--c4)"),"gxboom b4");
      case"natal":return fio("luz")+c(6,6,24,PECA.arvore)+p(74,6,16,PECA.estrela,"gxbrilha");
      case"halloween":return p(28,4,40,PECA.morcego,"gxvoa")+p(62,0,30,PECA.morcego,"gxvoa b2")+c(4,10,26,PECA.abobora)+c(86,14,22,PECA.abobora);
      case"junina":return fio("band");
      case"carnaval":return`<div class="gxchuva">${chuva("gxconf",26)}</div>`;
      case"pascoa":return c(5,14,16,PECA.ovo("#FFC94D","#B45CFF"))+c(10,18,14,PECA.ovo("#B45CFF","#FFE3A3"))+c(88,16,15,PECA.ovo("#6FA8DC","#F2F6FB"));
      case"estudante":return p(16,8,30,PECA.capelo,"gxvoa")+p(76,4,26,PECA.capelo,"gxvoa b2");
      case"professor":return p(18,8,18,PECA.estrela,"gxbrilha")+p(48,2,14,PECA.estrela,"gxbrilha b2")+p(82,10,18,PECA.estrela,"gxbrilha b3");
      case"cirio":return`<div class="gxchuva">${chuva("gxpet",18,i=>["#FFFFFF","#FFE3A3","#F7C6D9"][i%3])}</div>`+c(6,12,20,PECA.flor("#F2F6FB"))+c(90,14,18,PECA.flor("#F7C6D9"));
    }
    return"";
  }
  function temaPinta(){
    const t=ls("temas")==="0"?null:temaHoje(),h=document.documentElement;
    for(const c of[...h.classList])if(c.startsWith("gxt-"))h.classList.remove(c);
    document.querySelectorAll(".gxtema").forEach(e=>{if(!t||e.dataset.t!==t.id)e.remove()});
    if(!t)return;h.classList.add("gxt-"+t.id);
    const pal=document.querySelector(".palco");if(!pal)return;
    let d=pal.querySelector(":scope > .gxtema");
    if(!d){d=el(`<div class="gxtema" data-t="${t.id}" aria-hidden="true">${decoracao(t.id)}</div>`);const ag=pal.querySelector(":scope > .agua");ag?ag.after(d):pal.prepend(d)}
    /* --ceu = logo abaixo da contagem (faixa de céu); --chao = começo do rio (margens) */
    const a=pal.getBoundingClientRect(),rio=pal.querySelector(".rio")?.getBoundingClientRect(),mt=pal.querySelector(":scope > .mata")?.getBoundingClientRect();
    const ch=rio&&rio.height?rio.top-a.top:a.height*.55;d.style.setProperty("--chao",ch+"px");d.style.setProperty("--ceu",(mt&&mt.height?mt.top-a.top:ch)-34+"px");
  }
  function faixa(v,app){
    app.querySelector(".gxfaixa")?.remove();
    const t=ls("temas")==="0"?null:temaHoje();if(!t||v!==C.inicio)return;
    const k=t.id+"-"+new Date().getFullYear();if(ls("tema-fecha")===k)return;
    const f=el(`<div class="gxfaixa gxf-${t.id}" role="note"><p>${xe(t.f)}</p><button type="button" class="gxx" aria-label="Fechar o recado de ${xe(t.n)}">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`);
    f.querySelector("button").onclick=()=>{ls("tema-fecha",k);f.remove()};
    const dep=app.querySelector(":scope > .montop")||app.querySelector(".palco");dep?dep.after(f):app.prepend(f);
  }

  /* ---------- depois de cada render ---------- */
  function depois(){
    if(!C)return;const app=C.app(),v=C.view();if(!app)return;
    try{ouroPinta();temaPinta()}catch(e){}
    if(dom&&!C.treinando())domLiga(false);
    if(C.jogando()){app.querySelector(".gxdica")?.remove();return}
    try{faixa(v,app);aplicaOrdem(v,app);aplicaEsconde(v,app);dica(v,app)}catch(e){}
  }
  function init(cfg){
    C=cfg;
    corAplica(corTema());
    const b=el(`<button type="button" id="gxeng" class="gxeng" aria-label="Do seu jeito: tema, esconder o que não usa e outras opções">${ic(ENG)}</button>`);
    b.onclick=folha;const ref=cfg.botao();ref?ref.before(b):document.querySelector("header")?.append(b);
    ouroPinta();
    document.addEventListener("click",e=>{const d=e.target.closest("[data-gxdom]");if(d){const[g,m]=d.dataset.gxdom.split("|");d.disabled=true;expansao("Território Soberano",()=>{C.abreTreino(g,m==="novo");if(C.treinando())domLiga(true);depois()});return}
      const b=e.target.closest("[data-gxexp],[data-gxouro]");if(!b)return;if(b.dataset.gxexp!==undefined)expansao();else{ouroLiga(!ouro().on);C.render()}});
    if(!tut().b)setTimeout(()=>{if(!tut().b&&!C.jogando())boasVindas(0)},900);
  }
  /* raios roxos do cartão do Teimoso Soberano */
  const RAIOS='<svg class="gxraios" viewBox="0 0 140 176" aria-hidden="true"><path class="r1" d="M36 40L24 31l7-3-17-17"/><path class="r2" d="M104 40l12-9-7-3 17-17"/><path class="r3" d="M14 92L2 84l7-4-12-10"/><path class="r4" d="M126 92l12-8-7-4 12-10"/><path class="r5" d="M30 146l-12 9 7 4-13 13"/><path class="r6" d="M110 146l12 9-7 4 13 13"/></svg>';
  const sob=svg=>`<span class="gxsobw">${svg}${RAIOS}</span>`;
  return{sob,domBotao,init,depois,expansao,temaHoje,temaDe,boasVindas,ouro:{ganha:ouroGanha,liga:ouroLiga,estado:ouro}};
})();
