const aedes=require('aedes')(),http=require('http'),ws=require('ws'),fs=require('fs');
for(const p of[9001,9002]){const s=http.createServer();new ws.Server({server:s,handleProtocols:()=>'mqtt'}).on('connection',c=>aedes.handle(ws.createWebSocketStream(c)));s.listen(p)}
http.createServer((q,r)=>{r.setHeader('content-type','text/html;charset=utf-8');r.end(fs.readFileSync(__dirname+'/../index.html'))}).listen(9000);console.log('up');
