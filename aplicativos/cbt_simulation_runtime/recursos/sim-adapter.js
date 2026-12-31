/* CBT Web: adaptador de comunicação. O modelo original não depende da IHM. */
(function(){
 'use strict';
 const rt=window.CBTRuntime, id=window.CBTIdentity;
 const base='cbt-web-v1:'+location.pathname.split('/cbt_simulation_')[0];
 const bus=typeof BroadcastChannel==='function'?new BroadcastChannel(base):null;
 const instance=Math.random().toString(36).slice(2), started=Date.now()/1000;
 let frames=[], serial=0, prior='', history=[], last=performance.now();
 const sessionId=Date.now()*1000+Math.floor(Math.random()*1000), dbName='CBT_Web_Events_V1_'+id;
 // Abas independentes mantêm sessões de replay separadas. Cada lote é limitado.
 const dbPromise=new Promise(resolve=>{try{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>{r.result.createObjectStore('sessions',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);}catch{resolve(null);}});
 async function saveSession(){const db=await dbPromise;if(!db)return;try{const tx=db.transaction('sessions','readwrite');const store=tx.objectStore('sessions');store.put({id:sessionId,started,frames:frames.slice(-30000)});const keys=store.getAllKeys();keys.onsuccess=()=>{for(const k of keys.result.slice(0,Math.max(0,keys.result.length-10)))if(k!==sessionId)store.delete(k);};}catch{}}
 async function allSessions(){const db=await dbPromise;let list=[];if(db)try{list=await new Promise((resolve,reject)=>{const r=db.transaction('sessions').objectStore('sessions').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}catch{}return [...list.filter(x=>x.id!==sessionId),{id:sessionId,started,frames}].sort((a,b)=>b.id-a.id);}
 setInterval(saveSession,5000);window.addEventListener('pagehide',saveSession);

 const safeState=()=>rt.state();
 function record(kind='sample',action=''){
  const snapshot=safeState(), key=JSON.stringify(snapshot);
  if(kind==='sample'&&key===prior)return;
  prior=key;frames.push({id:++serial,session_id:sessionId,ts:Date.now()/1000,elapsed:Date.now()/1000-started,kind,action,snapshot});
  if(frames.length>30000)frames.shift();
 }
 function command(cmd,remote=false){rt.control(cmd,remote);record('command',cmd);return safeState();}
 function announce(){bus?.postMessage({type:'state',id,instance,state:safeState(),signals:window.CBTSignals||[]});}
 const dt=rt.dt||.02; setInterval(()=>{const now=performance.now();rt.tick(Math.min(.25,(now-last)/1000));last=now;},dt*1000);
 setInterval(()=>{record();history.push(safeState());if(history.length>2400)history.shift();announce();},500);
 record();announce();
 bus?.addEventListener('message',e=>{const m=e.data;if(m.type==='discover')announce();if(m.type==='command'&&m.instance===instance){try{const state=command(m.cmd,true);bus.postMessage({type:'ack',request:m.request,ok:true,state});announce();}catch(err){bus.postMessage({type:'ack',request:m.request,ok:false,error:err.message});}}});
 const native=window.fetch.bind(window);
 function csv(){const rows=rt.history?rt.history():history;const keys=Object.keys(rows[0]||safeState()).filter(k=>typeof safeState()[k]!=='object');return [keys.join(';'),...rows.map(r=>keys.map(k=>r[k]??'').join(';'))].join('\r\n');}
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
 window.fetch=async(input,init={})=>{
  if(typeof input!=='string'||!input.startsWith('api/'))return native(input,init);
  const u=new URL(input,'https://cbt.invalid/'), p=u.pathname;
  try {
   if(p==='/api/state')return reply(safeState());
   if(p==='/api/history')return reply(rt.history?rt.history():history);
   if(p.startsWith('/api/control/')&&init.method==='POST')return reply(command(decodeURIComponent(p.slice(13))));
   if(p==='/api/sessions')return reply((await allSessions()).map(x=>({id:x.id,started:x.started,frames:x.frames.length})));
   if(p==='/api/replay'){const selected=(await allSessions()).find(x=>x.id===Number(u.searchParams.get('session')));return reply(selected?.frames.slice(0,30000)||[]);}
   if(p==='/api/dbviewer'){
    const q=u.searchParams,page=Math.max(1,Number(q.get('page'))||1),kind=q.get('kind'),search=(q.get('search')||'').toLowerCase();
    const sessions=await allSessions(), selected=Number(q.get('session')||0);const rows=sessions.filter(x=>!selected||x.id===selected).flatMap(x=>x.frames).filter(x=>(!kind||['all','0'].includes(kind)||x.kind===kind)&&JSON.stringify(x).toLowerCase().includes(search)).reverse();
    return reply({db:'IndexedDB / sessão Web (não SQLite)',page,total:rows.length,rows:rows.slice((page-1)*50,page*50).map(x=>({...x,snapshot:JSON.stringify(x.snapshot)}))});
   }
   if(p==='/api/history.csv')return new Response(csv());
   return reply({error:'Rota indisponível no modo Web'},404);
  }catch(e){return reply({error:e.message},e.status||400);}
 };
 function download(name,data,type){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
 document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('a[href="api/history.csv"]').forEach(a=>a.onclick=e=>{e.preventDefault();download('historico.csv',csv(),'text/csv');});
  const b=document.createElement('button');b.textContent='↓ Eventos JSON';b.title='Exportar registros desta sessão';b.style.cssText='position:fixed;bottom:4px;right:4px;z-index:9999;font-size:11px';b.onclick=()=>download(id.split('/').pop()+'_eventos.json',JSON.stringify(frames),'application/json');document.body.append(b);
 });
})();
