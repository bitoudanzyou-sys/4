// セーブ: 端末保存なし+クラウド(模擬)で、閉じて別ページで再開。旧版セーブの移行も
const L=require('./lib.js'),fs=require('fs'),D=__dirname+'/../src/';const G=new Function(['content','content2','content3','content4','content5','game'].map(f=>fs.readFileSync(D+f+'.js','utf8')).join('\n')+';return{newGame,reduce,need,ai}')();
const store={};
const mock=async(c,noLS)=>{await c.exposeFunction('_db',(op,p,v)=>{if(op=='list')return Object.entries(store).filter(([k])=>k.startsWith(p+'/')).map(([k,v])=>[k.slice(p.length+1),v]);if(op=='set')store[p]=v;if(op=='del')delete store[p]});
 await c.addInitScript(n=>{window.claude={use:async k=>k=='room'?null:k=='user'?{id:async()=>'U1'}:{collection:p=>({get:async()=>({docs:(await _db('list',p)).map(([id,v])=>({id,data:()=>Object.freeze(v)}))}),doc:id=>({set:v=>_db('set',p+'/'+id,v),delete:()=>_db('del',p+'/'+id)})})}};
 if(n){Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})}},noLS)};
(async()=>{const b=await L.launch();const o={viewport:{width:375,height:667},isMobile:true,hasTouch:true},errs=[];
let c=await b.newContext(o);await mock(c,true);let p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9000/');await p.click('[data-a=local]');for(let i=0;i<4;i++)await p.fill('#ln'+i,['ケンタ','みさき','ユウジ','あおい'][i]);await p.click('[data-a=lstart]');
const shot={};const t=Date.now();let k;while(Date.now()-t<32000){for(const[n,q]of[['fork','.rt'],['gi','.head ~ .pad .gi, .head + .pad .gi'],['turn','[data-a=spin]']])if(!shot[n]&&await p.$(q)&&!(n=='gi'&&await p.$('#main .opt [data-v="0"]'))){shot[n]=1;await p.screenshot({path:'n_'+n+'.png'})}k=await L.act(p);if(/OVERFLOW/.test(k))console.log('OV',k);await p.waitForTimeout(150)}
await p.waitForTimeout(1800);const bar=await p.textContent('#svs');const key=Object.keys(store)[0],before=JSON.parse(store[key].json);await c.close();
c=await b.newContext(o);await mock(c,true);p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9000/');await p.waitForSelector('[data-a=resume]');await p.screenshot({path:'n_title.png'});await p.click('[data-a=resume]');await p.waitForSelector('#main');
await p.click('[data-a=menu]');await p.click('[data-a=save]');await p.waitForTimeout(1500);const after=JSON.parse(store[key].json);
console.log('状態表示',bar,'| 保存先',key.replace(/g\w+$/,'g*'),'| 閉じて再開で一致',JSON.stringify(before)==JSON.stringify(after),'巡',after.st.round,'件数',Object.keys(store).length);
await p.click('[data-a=close]');await p.click('[data-a=menu]');await p.click('[data-a=quit]');await p.click('[data-a=delsv]');await p.click('[data-a=delsv]');await p.waitForTimeout(1200);console.log('削除後の件数',Object.keys(store).length);await c.close();
// 旧版
let st=G.newGame([0,1,2,3].map(i=>({id:'l'+i,name:'旧'+i,av:i,cpu:i>1})),'long',9,1);for(let i=0;i<60||st.ph!='turn';i++){const q={};G.need(st).forEach(x=>q[x]=G.ai(st,x));st=G.reduce(st,q)}
st.pl.forEach((q,i)=>{if(!q.dead)q.pos=[8,14,20,25][i]});for(const f of['nd','v','rows','goal','gi'])delete st[f];st.L=32;st.sb=[5,12,20,26];st.bd='s'+'b'.repeat(31)+'x';st.op=[0,8,32];
p=await L.mk(b,'旧',{ls:{gl3_local:JSON.stringify({st,at:Date.now()})}});await p.goto('http://localhost:9000/');await p.click('[data-a=resume]');const r0=st.round;for(const e=Date.now()+9000;Date.now()<e;){await L.act(p);await p.waitForTimeout(150)}const s=await p.evaluate(()=>JSON.parse(Object.values(JSON.parse(localStorage.gl_saves))[0].json).st);console.log('旧版の続き 巡',r0,'n',st.n,'→',s.n,'errs',errs.concat(p.errs));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
