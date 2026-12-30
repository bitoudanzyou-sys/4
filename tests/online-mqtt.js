const L=require('./lib.js');(async()=>{const b=await L.launch(),P=[];for(const n of['タロウ','<i>花子','ケンジ','さくら'])P.push(await L.mk(b,n));
const h=P[0];await h.goto('http://localhost:9000/');await h.screenshot({path:'s1.png',fullPage:false});await h.evaluate(()=>document.querySelector('.scr').scrollTo(0,999));await h.screenshot({path:'s1b.png'});await h.click('[data-a=create]');await h.waitForTimeout(800);const url=h.url();
for(const p of P.slice(1)){await p.goto(url);await p.click('[data-a=join]')}
await h.waitForFunction(()=>document.querySelectorAll('.seat svg').length==4,null,{timeout:9000});await h.waitForTimeout(300);await h.screenshot({path:'s2.png'});
await h.click('[data-a=start]');await P[3].waitForSelector('#main');await P[1].screenshot({path:'s3.png'});
const seen={},shot={};const end=Date.now()+36000;let rel=0,k,betd=0;
while(Date.now()<end){for(const p of P){k=await L.act(p);const a=k.split(':')[0];seen[a]=(seen[a]||0)+1;if(/OVERFLOW/.test(k))console.log('OV',k)}
 for(const p of P){const ph=await p.evaluate(()=>document.querySelector('.whl')?'wheel':document.querySelector('#mg')?'mg':document.querySelector('.good,.bad')?'res':document.querySelector('.rt:not(:disabled)')?'fork':document.querySelector('.gi')?'gi':document.querySelector('[data-a=opt]')?'card':document.querySelector('[data-a=bet]')?'bet':document.querySelector('.rw')?'gres':'');if(ph&&!shot[ph]){shot[ph]=1;await p.waitForTimeout(ph=='wheel'?1700:50);await p.screenshot({path:'g_'+ph+'.png'})}
  if(ph=='bet'&&!betd++){await p.tap('[data-a=bet]');await p.tap('[data-a=re]')}}
 if(!rel&&Date.now()>end-22000){rel=1;const n=await P[2].evaluate(()=>JSON.parse(localStorage['gl8_room_'+location.hash.slice(1)]).st.n);await P[2].reload();await P[2].waitForSelector('#main',{timeout:5000});console.log('reload復帰OK n=',n)}
 await h.waitForTimeout(120)}
await h.waitForTimeout(2500);const S=await Promise.all(P.map(p=>p.evaluate(()=>JSON.stringify(JSON.parse(localStorage['gl8_room_'+location.hash.slice(1)]).st))));
console.log('4台の状態一致',new Set(S).size==1,'n',S.map(s=>JSON.parse(s).n),'round',JSON.parse(S[0]).round,seen,'errs',P.flatMap(p=>p.errs));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
