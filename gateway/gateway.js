'use strict';
// Gateway opcional, sem instalação de dependências. Somente loopback HTTP;
// destino TCP configurado explicitamente em config.json e protocolo CBT de leitura.
const http=require('node:http'),net=require('node:net'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'config.json'),'utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.png':'image/png'};
function query(cmd){return new Promise((resolve,reject)=>{const s=net.createConnection({host:cfg.host,port:cfg.port});let b='';s.setTimeout(2500);s.on('connect',()=>s.write(cmd+'\n'));s.on('data',d=>{b+=d;if(b.length>1000000){s.destroy();reject(Error('Resposta muito grande'));}if(b.includes('\n')){s.destroy();try{resolve(JSON.parse(b.split('\n')[0]));}catch(e){reject(e);}}});s.on('timeout',()=>{s.destroy();reject(Error('Tempo limite TCP'));});s.on('error',reject);s.on('end',()=>reject(Error('Conexão encerrada sem resposta')));});}
http.createServer(async(req,res)=>{const send=(status,data,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);};try{
 if(req.method!=='GET'||!['127.0.0.1:8788','localhost:8788'].includes(req.headers.host))return send(403,'Acesso somente local.');
 const u=new URL(req.url,'http://127.0.0.1:8788');
 if(u.pathname==='/gateway/telemetry'){const cmd=u.searchParams.get('query');if(!['STATE','TELEMETRY'].includes(cmd))return send(400,'Comando inválido');return send(200,JSON.stringify(await query(cmd)),'application/json');}
 const p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(p!==root&&!p.startsWith(root+path.sep))return send(403,'Caminho inválido');let f=p;if(fs.statSync(p).isDirectory())f=path.join(p,'index.html');if(f.startsWith(path.join(root,'gateway')+path.sep))return send(403,'Configuração privada');send(200,fs.readFileSync(f),types[path.extname(f)]||'application/octet-stream');
 }catch(e){send(404,e.message);}}).listen(8788,'127.0.0.1',()=>{console.log('CBT local: http://127.0.0.1:8788/');if(process.platform==='win32')require('node:child_process').spawn('rundll32.exe',['url.dll,FileProtocolHandler','http://127.0.0.1:8788/'],{detached:true,stdio:'ignore'}).unref();});
