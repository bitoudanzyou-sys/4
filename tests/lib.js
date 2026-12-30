const{chromium}=require('playwright');const fs=require('fs');
exports.BR='["ws://localhost:9001","ws://localhost:9002","ws://localhost:9009"]';
exports.launch=()=>chromium.launch();
exports.mk=async(b,name,extra={})=>{const c=await b.newContext({viewport:{width:375,height:667},hasTouch:true,isMobile:true});await c.addInitScript(([br,n,e])=>{localStorage.setItem('gl_brokers',br);if(!localStorage.gl_prof)localStorage.setItem('gl_prof',JSON.stringify({name:n,av:n.charCodeAt(0)%6,...(e.id?{id:e.id}:{})}));for(const k in e.ls||{})if(!localStorage.getItem(k))localStorage.setItem(k,e.ls[k])},[exports.BR,name,extra]);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.nm=name;return p};
// 画面にあるボタンを1つ押す
exports.act=async(p,seen)=>{const k=await p.evaluate(()=>{
 const v=document.querySelector('#main');if(!v)return 'nomain';const over=document.documentElement.scrollWidth>innerWidth||v.scrollWidth>v.clientWidth+1;
 const t=(v.querySelector('h1,h2')||{}).textContent+(over?' OVERFLOW':'');
 const mg=v.querySelector('#mg:not(:disabled)');if(mg){mg.dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true}));return 'mg:'+t}
 const og=v.querySelector('#og');if(og){og.value='<b>テスト</b>答え'+Math.random().toFixed(2);v.querySelector('[data-a=og]').click();return 'og:'+t}
 const hk=[...v.querySelectorAll('.odd button')].find(x=>x.textContent=='墓');if(hk){hk.click();return 'odd:'+t}
 const b=[...v.querySelectorAll('button:not(:disabled)')].filter(x=>!['bet','again','quit','copyr','text','noopt','nouse'].includes(x.dataset.a));
 if(!b.length){const w=v.querySelector('[data-a=nouse]');if(w){w.click();return 'back:'+t}return 'idle:'+t}const x=b[Math.floor(Math.random()*b.length)];x.click();return x.dataset.a+':'+t});return k};
