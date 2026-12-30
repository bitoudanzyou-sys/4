// 終盤の状態を植えて、1人が離脱→代打→裁き→結果→再戦
const L=require('./lib.js'),fs=require('fs'),D=__dirname+'/../src/';const G=new Function(fs.readFileSync(D+'content.js','utf8')+fs.readFileSync(D+'content2.js','utf8')+fs.readFileSync(D+'content3.js','utf8')+fs.readFileSync(D+'content4.js','utf8')+fs.readFileSync(D+'content5.js','utf8')+fs.readFileSync(D+'game.js','utf8')+';return{newGame,reduce,need,ai}')();
let st=G.newGame(['aa','bb','cc','dd'].map((id,i)=>({id,name:'故人'+id,av:i})),'short',5,1);while(!(st.round==6&&st.ph=='turn'&&st.cur==2)){const i={};G.need(st).forEach(x=>i[x]=G.ai(st,x));st=G.reduce(st,i)}
(async()=>{const b=await L.launch(),P=[];for(const id of['aa','bb','cc'])P.push(await L.mk(b,'故人'+id,{id,ls:{gl_last:'ZZTEST',gl8_room_ZZTEST:JSON.stringify({st,n:0,v:null,at:Date.now()})}}));
await Promise.all(P.map(p=>p.goto('http://localhost:9000/#ZZTEST')));let prox=0,k,t=Date.now(),c=0;
for(;Date.now()-t<56000;){for(const p of P){k=await L.act(p);if(/OVERFLOW/.test(k))console.log('OV',k);const q=await p.$('[data-a=prox]');if(q){if(!prox)await p.screenshot({path:'e_prox.png'});prox++;await q.click().catch(()=>{})}
 if(!c&&await p.$('.kai')){c=1;await p.screenshot({path:'e_court.png'})}}
 if(await P[0].$('.rank'))break;await P[0].waitForTimeout(150)}
console.log('結果画面',!!await P[0].$('.rank'),'代打',prox);await P[0].waitForTimeout(300);await P[0].screenshot({path:'e_end.png'});await P[0].click('[data-a=again]');await P[1].waitForFunction(()=>/親ガチャ/.test(document.body.textContent),null,{timeout:4000});console.log('再戦OK errs',P.flatMap(p=>p.errs));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
