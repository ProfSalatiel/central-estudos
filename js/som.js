/* Ganbá - sons, feitos na hora pelo navegador (Web Audio), sem arquivo de áudio.
   Quatro regras: poucos momentos, volume baixo, só depois de um toque da pessoa, e nunca atrapalhar o app (sem suporte ou recusado = silêncio).
   SOM.toca(nome): carimbo = Feito marcado; acerto = resposta certa quando a correção aparece na hora (no modo prova e no erro, silêncio); tada = dentro de VISUAL.festa; nivel = nível novo ou conquista (aba Conquistas); raio = ao começar o Treino relâmpago.
   Som novo: uma função em SONS(c = contexto, s = saída, t = quando começa). O botão #bsom liga e desliga; a escolha fica neste aparelho, em central-estudos:som (0 = desligado). */
(() => {
"use strict";
const KEY_SOM="central-estudos:som",Audio_=window.AudioContext||window.webkitAudioContext;
let somOn=true,aCtx=null,aSai=null,aDorme=null;try{somOn=localStorage.getItem(KEY_SOM)!=="0"}catch(e){}
/* uma nota: sobe em `a` segundos, dura `d` e some; `ate` faz a altura escorregar em `em` segundos; `seg` segura o volume antes de sumir */
function nota(c,s,t,{f,v,d,a=.006,tipo="sine",ate=0,em=.1,seg=0}){
  const o=c.createOscillator(),g=c.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t);if(ate)o.frequency.exponentialRampToValueAtTime(ate,t+em);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);if(seg)g.gain.setValueAtTime(v,t+a+seg);g.gain.exponentialRampToValueAtTime(.0004,t+d);g.gain.linearRampToValueAtTime(0,t+d+.02);
  o.connect(g);g.connect(s);o.start(t);o.stop(t+d+.04);
}
const tecla=(c,s,t,f,v,d)=>{nota(c,s,t,{f,v,d});nota(c,s,t,{f:f*2,v:v*.22,d:d*.6});nota(c,s,t,{f:f*5.4,v:v*.05,d:.07,a:.002})}; /* parece uma kalimba */
/* pulso macio: onda quadrada que passa por um filtro */
function pulso(c,s,t,{f,v,d,seg=.02}){const m=c.createBiquadFilter();m.type="lowpass";m.Q.value=.5;m.frequency.setValueAtTime(2600,t);m.frequency.exponentialRampToValueAtTime(900,t+d);m.connect(s);nota(c,m,t,{f,v,d,seg,a:.004,tipo:"square"})}
const SONS={
  carimbo(c,s,t){for(const f of[783.99,987.77])pulso(c,s,t,{f,v:.05,d:.09});for(const f of[659.26,1046.5]){pulso(c,s,t+.12,{f,v:.05,d:.32,seg:.05});tecla(c,s,t+.12,f,.05,.45)}},
  raio(c,s,t){[392,523.25,659.26,880].forEach((f,i)=>pulso(c,s,t+i*.055,{f,v:.045,d:.08}));for(const f of[783.99,1174.66]){pulso(c,s,t+.25,{f,v:.045,d:.34,seg:.05});tecla(c,s,t+.25,f,.05,.5)}},
  nivel(c,s,t){[[523.25,0,.09],[659.26,.09,.09],[587.33,.18,.09],[783.99,.27,.09],[880,.36,.09]].forEach(([f,q,d])=>{pulso(c,s,t+q,{f,v:.05,d});pulso(c,s,t+q,{f:f/2,v:.03,d})});for(const f of[659.26,987.77,1318.51]){pulso(c,s,t+.48,{f,v:.045,d:.5,seg:.12});tecla(c,s,t+.48,f,.05,.7)}},
  acerto(c,s,t){tecla(c,s,t,659.26,.15,.42);tecla(c,s,t+.1,987.77,.15,.7)},
  tada(c,s,t){
    const m=c.createBiquadFilter();m.type="lowpass";m.Q.value=.4;m.frequency.setValueAtTime(1500,t);m.frequency.linearRampToValueAtTime(2600,t+.3);m.frequency.linearRampToValueAtTime(1100,t+1.7);m.connect(s);
    for(const f of[392,523.25,659.26]){nota(c,m,t,{f,v:.075,d:.17,a:.015,seg:.07,tipo:"triangle"});nota(c,m,t,{f:f*1.003,v:.022,d:.17,a:.015,seg:.07,tipo:"sawtooth"})}
    for(const f of[523.25,659.26,783.99,1046.5]){nota(c,m,t+.19,{f,v:.075,d:1.5,a:.025,seg:.3,tipo:"triangle"});nota(c,m,t+.19,{f:f*1.003,v:.02,d:1.3,a:.03,seg:.3,tipo:"sawtooth"})}
    [1567.98,2093,2637.02,3135.96].forEach((f,i)=>tecla(c,s,t+.5+i*.1,f,.035,.6));
  }
};
/* saída com um eco curto e baixinho, para não soar seco */
function somSaida(c){const s=c.createGain(),e=c.createDelay(.5),r=c.createGain(),p=c.createBiquadFilter();s.gain.value=1.5;e.delayTime.value=.14;r.gain.value=.2;p.type="lowpass";p.frequency.value=1800;s.connect(c.destination);s.connect(e);e.connect(p);p.connect(r);r.connect(c.destination);r.connect(e);return s}
/* o navegador só libera o som num toque: tocar sempre dentro de um clique. Dorme sozinho depois de 5 s, para não gastar bateria. */
function somAcorda(){
  if(!somOn||!Audio_)return null;
  try{
    if(!aCtx){aCtx=new Audio_();aSai=somSaida(aCtx)}
    clearTimeout(aDorme);aDorme=setTimeout(()=>{try{aCtx?.suspend()?.catch(()=>{})}catch(e){}},5000);
    if(aCtx.state!=="running")Promise.resolve(aCtx.resume()).catch(()=>{});
    return aCtx;
  }catch(e){return null}
}
function toca(n){
  const c=!document.hidden&&somAcorda();if(!c)return;
  const vai=()=>{try{if(c===aCtx&&c.state==="running")SONS[n](c,aSai,c.currentTime+.015)}catch(e){}};
  if(c.state==="running")return vai();
  const t0=Date.now();try{Promise.resolve(c.resume()).then(()=>{if(Date.now()-t0<700)vai()}).catch(()=>{})}catch(e){} /* atrasado demais: melhor não tocar */
}
/* liga ou desliga; ao ligar, toca o carimbo para a pessoa saber que está ouvindo */
function troca(){
  somOn=!somOn;try{somOn?localStorage.removeItem(KEY_SOM):localStorage.setItem(KEY_SOM,"0")}catch(e){}
  if(somOn)toca("carimbo");else{clearTimeout(aDorme);try{aCtx?.close()?.catch(()=>{})}catch(e){}aCtx=null}
  return somOn;
}
window.SOM = { toca, troca, ligado: () => somOn, tem: !!Audio_ };
})();
