/* CBT WEB R1 — gerenciador virtual. Núcleo físico original, separado da IHM.
   A camada de comunicação substitui exclusivamente HTTP/Node local por RPC
   no navegador. Nenhum socket físico, CPU/RAM inventada ou processo externo. */
(function () {
    'use strict';
    const isStudio = (window.CBT_SIMULATION_KIND ? window.CBT_SIMULATION_KIND==='studio' : location.pathname.includes('cbt_simulation_studio'));
    const namespace = 'CBT.web.r1.' + (isStudio ? 'studio' : 'runtime');
    const session = (globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random()).replace(/[^a-zA-Z0-9-]/g,'');
    const clone = value => structuredClone(value);
    const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(namespace+'.'+key)) ?? clone(fallback); } catch { return clone(fallback); } };
    const write = (key, value) => { try { localStorage.setItem(namespace+'.'+key, JSON.stringify(value)); } catch {} };
    let config = read('config',window.CBTDefaults), projects = read('projects',{}), ports = read('ports',window.CBTDefaultPorts);
    let powered = read('power',true), events = read('events',[]), traffic = [], requests=0, errors=0;
    const started=Date.now(), running=new Map(), archives=new Map();
    const active={integracao:true,studio:false,rede:false,switch:false,ipms:false};
    let linkEnabled=false, linkRows=[], selector={state:'idle'}, lastInventory=[];
    const signalOf=(item,name)=>item?.signals?.find(x=>x.name===name);
    const getItem=id=>config.simulators.find(s=>s.id===Number(id));
    const fmt=id=>'SIM '+String(id).padStart(2,'0');
    const fail=(msg,status=400)=>{const e=new Error(msg);e.status=status;throw e;};
    const unavailable=()=>fail('Disponível apenas nas versões locais com Node.js/gateway físico.',409);
    function log(message){events.push([new Date().toLocaleString('pt-BR'),String(message)]);events=events.slice(-500);write('events',events);}
    function frameLog(port,method,path,kind,status,data){
        requests++;if(status>=400)errors++;
        traffic.push({time:new Date().toISOString(),protocol:'VIRTUAL/JSON',port,source:'Navegador',destination:port?('Porta '+port):'Gerenciador',method,path,kind,status,bytes:JSON.stringify(data??{}).length});
        if(traffic.length>1000)traffic.shift();
    }
    function syncPorts() {
        for(const p of ports.filter(x=>x.id>=3&&x.id<=8)){
            const sim=getItem(p.id-2);
            // Só cria a associação padrão para uma porta ainda sem configuração.
            if(sim?.enabled && !p.url && !p.manual)p.url='http://'+(sim.ip||'127.0.0.1')+':'+sim.port+'/api/state';
        }
    }
    function portItem(p){try{const u=new URL(p.url);return config.simulators.find(s=>Number(u.port)===Number(s.port)&&u.hostname===(s.ip||'127.0.0.1'));}catch{return null;}}
    function virtualSwitch() {
        syncPorts();
        return {powered:powered&&active.switch,requests,errors,uptime_s:Math.floor((Date.now()-started)/1000),ports:ports.map(p=>{
            const item=portItem(p);let connected=false;
            if(powered&&active.switch&&p.cable_connected&&p.url){
                if(p.id===1&&p.url.includes(':8200'))connected=active.ipms;
                else if(p.id===2&&p.url.includes(':8080'))connected=active.integracao;
                else connected=Boolean(item&&running.has(item.id));
            }
            const status=!powered||!active.switch?'DESLIGADO':!p.cable_connected?'SEM CABO':!p.url?'DESCONFIGURADO':connected?'LINK':'OFFLINE';
            return {...p,link:connected,status,latency_ms:null,last_seen:connected?new Date().toISOString():null,last_error:connected?'':status};
        })};
    }
    const saveCfg=()=>{write('config',config);write('projects',projects);write('ports',ports);};
    function normalize(data) {
        if(!Array.isArray(data?.simulators)||!Array.isArray(data?.connections??[]))fail('Cadastro inválido.');
        const ids=new Set(),usedPorts=new Set();
        const sims=data.simulators.map(s=>{
            const id=Number(s.id),port=Number(s.port);
            if(!Number.isInteger(id)||id<1||id>11||ids.has(id)||!String(s.name||'').trim())fail('Identificador ou nome inválido.');
            if(!Number.isInteger(port)||port<0||port>65535||(port&&usedPorts.has(port)))fail('Porta virtual inválida ou duplicada.');
            ids.add(id);if(port)usedPorts.add(port);
            const prior=getItem(id),webModel=s.webModel||prior?.webModel||(id<=2?'SIM_'+String(id).padStart(2,'0'):'');
            const projectKey=s.projectKey||prior?.projectKey||Object.keys(projects).find(k=>s.source?.includes(k)||s.cwd?.includes(k)||s.args?.some(a=>String(a).includes(k)));
            if(s.projectKey&& !projects[s.projectKey])fail('Projeto importado não existe neste navegador; importe o projeto JSON.');
            return {...s,id,port,name:String(s.name).trim(),ip:s.ip||'127.0.0.1',enabled:!!s.enabled,webModel,projectKey,exe:'Navegador',signals:Array.isArray(s.signals)?s.signals:prior?.signals||[]};
        });
        const connections=(data.connections||[]).map(l=>({from:Number(l.from),to:Number(l.to),out:String(l.out||''),input:String(l.input||'')}));
        for(const l of connections)if(!ids.has(l.from)||!ids.has(l.to)||l.from===l.to||!l.out||!l.input)fail('Conexão inválida.');
        return {simulators:sims.sort((a,b)=>a.id-b.id),connections};
    }
    function updateConfig(data){
        const next=normalize(data);
        for(const [id] of running){const a=getItem(id),b=next.simulators.find(x=>x.id===id);if(!b||a.port!==b.port||a.projectKey!==b.projectKey||!b.enabled)fail('Pare o simulador antes de alterar o cadastro.');}
        config=next;linkEnabled=false;syncPorts();saveCfg();log('Cadastro atualizado');return clone(config);
    }
    function openArchive(id) {
        return new Promise(resolve=>{try{
            const r=indexedDB.open(namespace+'.events.'+id,1);
            r.onupgradeneeded=()=>r.result.createObjectStore('sessions',{keyPath:'id'});
            r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);
        }catch{resolve(null);}});
    }
    function archive(id) {if(!archives.has(id))archives.set(id,{db:openArchive(id),memory:[]});return archives.get(id);}
    function record(entry,kind='sample',action=''){
        const snapshot=entry.runtime.state(), key=JSON.stringify(snapshot);
        if(kind==='sample'&&key===entry.prior)return;
        entry.prior=key;const now=Date.now()/1000;
        entry.frames.push({id:++entry.serial,session_id:entry.sessionId,ts:now,elapsed:now-entry.started,kind,action,snapshot:clone(snapshot)});
        if(entry.frames.length>30000)entry.frames.shift();
    }
    async function persistSession(id,entry) {
        const box=archive(id), row={id:entry.sessionId,started:entry.started,frames:clone(entry.frames)};
        box.memory=box.memory.filter(x=>x.id!==row.id).concat(row).slice(-10);
        const db=await box.db;if(!db)return;
        try{
            const tx=db.transaction('sessions','readwrite'),store=tx.objectStore('sessions');store.put(row);
            const ks=store.getAllKeys();ks.onsuccess=()=>{for(const k of ks.result.slice(0,Math.max(0,ks.result.length-10)))store.delete(k);};
        }catch{}
    }
    async function getSessions(id) {
        const box=archive(id),db=await box.db;let rows=[];
        if(db)try{rows=await new Promise((resolve,reject)=>{const q=db.transaction('sessions').objectStore('sessions').getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}catch{}
        const map=new Map(rows.map(x=>[x.id,x]));for(const x of box.memory)map.set(x.id,x);
        const x=running.get(id);if(x)map.set(x.sessionId,{id:x.sessionId,started:x.started,frames:x.frames});
        return [...map.values()].sort((a,b)=>b.id-a.id);
    }
    function create(id) {
        const item=getItem(id);if(!item||!item.enabled)fail('Simulador não habilitado.');
        if(item.ip!=='127.0.0.1')fail('Endereço físico requer gateway local.');
        if(running.has(id))return;
        let result;
        if(item.projectKey&&projects[item.projectKey]){
            const project=projects[item.projectKey],model=CBTEngine.createModel(project);
            result={runtime:(project.profile?CBTProfileRuntime:CBTVisualRuntime)(model),signals:CBTLibrary.catalog(project)};
        } else if(item.webModel==='SIM_01')result=CBTFactory1();
        else if(item.webModel==='SIM_02')result=CBTFactory2();
        else fail('Importe um arquivo projeto.json do Studio para este cadastro.');
        const now=Date.now();
        const entry={...result,sessionId:now*1000+Math.floor(Math.random()*1000),started:now/1000,frames:[],serial:0,prior:'',elapsed:0,history:[]};
        running.set(id,entry);record(entry);log(fmt(id)+' iniciado no navegador.');
    }
    function stop(id){const e=running.get(id);if(!e)return;record(e,'command','stop process');void persistSession(id,e);running.delete(id);log(fmt(id)+' encerrado.');}
    function stateFor(id){const e=running.get(id);if(!e)fail('Simulador offline.',503);return e.runtime.state();}
    function command(id,cmd,remote=false,port=null){
        const e=running.get(id);if(!e)fail('Simulador offline.',503);
        try{e.runtime.control(cmd,remote);record(e,'command',cmd);log(fmt(id)+' · '+(remote?'REMOTO':'LOCAL')+' · '+cmd+' aceito');return e.runtime.state();}
        catch(err){log(fmt(id)+' · '+cmd+' recusado: '+err.message);fail(err.message,err.status||400);}
    }
    function telemetry(id){
        const state=stateFor(id),item=getItem(id), e=running.get(id);
        const units=new Map((e.signals||[]).map(s=>[s.name,s.unit]));
        return {schema:'cbt.telemetry/1',simulator:fmt(id)+' — '+item.name,timestamp:new Date().toISOString(),variables:Object.entries(state).filter(([,v])=>typeof v!=='object').map(([name,value])=>({name,value,unit:units.get(name)||null})),alarms:Object.entries(state.cpi||{}).filter(([,v])=>v.status!=='NORMAL').map(([name,v])=>({name,status:v.status})).concat(state.fault?[{name:'fault',status:state.fault}]:[]),state};
    }
    function summaries(){
        return Object.fromEntries(config.simulators.map(s=>{
            const e=running.get(s.id),d=e?.runtime.state();
            return [s.id,{online:!!e,running:!!e,starting:false,simulation:!!(d?.simulation??d?.running),mode:d?.mode,fault:d?.fault||0,valores:d?.valores||[d?.voltage??null,d?.current??null,d?.rpm??null],cpu:null,ram_mb:null}];
        }));
    }
    function gatewayPort(port, requireIpms=true) {
        const sw=virtualSwitch(),p=sw.ports.find(p=>p.id===port);
        if(!sw.powered)fail('Switch desligado.',503);
        if(requireIpms&&!sw.ports.find(p=>p.id===1)?.cable_connected)fail('Cabo IPMS desconectado.',503);
        if(!p?.link)fail('Porta desconectada ou simulador offline.',503);
        const sim=portItem(p);if(!sim)fail('Sem simulador nesta porta.',404);return sim.id;
    }
    function getLink(l) {
        const a=getItem(l.from),b=getItem(l.to),o=signalOf(a,l.out),i=signalOf(b,l.input);
        if(!a||!b||!o||!i||!String(o.access).includes('R')||!String(i.access).includes('W')||o.type!=='number'||i.type!=='number'||(o.unit||'')!==(i.unit||'')||['mode','start','stop','pause','reset','speed','dt','method'].includes(l.input))fail('Conexão exige sinais numéricos R/RW → W/RW e unidades iguais.');
        return [a,b];
    }
    function cycleLinks() {
        if(!linkEnabled)return;
        const snapshots=new Map([...running].map(([id,e])=>[id,e.runtime.state()]));
        linkRows=config.connections.map(l=>{
            const row={...l,value:null,status:'Aguardando'};
            try {
                getLink(l);const a=snapshots.get(l.from),b=snapshots.get(l.to);
                if(!a||!b)throw Error('Origem ou destino offline');
                if(b.mode!=='remote')throw Error('Destino em Local');
                if(typeof a[l.out]!=='number'||!Number.isFinite(a[l.out]))throw Error('Sinal indisponível');
                row.value=a[l.out];if(b[l.input]!==row.value)command(l.to,l.input+'/'+row.value,true);
                row.status='Sincronizado';
            }catch(e){row.status=e.message;}
            return row;
        });
    }
    let last=performance.now();
    setInterval(()=>{const now=performance.now(),dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
        for(const e of running.values()){
            try{const step=e.runtime.dt||.02;e.elapsed+=dt;
                if(step>=.1){while(e.elapsed>=step){e.runtime.tick();e.elapsed-=step;}}
                else {e.runtime.tick(dt);e.elapsed=0;}
            }catch(err){console.error(err);}
        }
    },20);
    setInterval(()=>{for(const e of running.values()){record(e);e.history.push(clone(e.runtime.state()));if(e.history.length>2400)e.history.shift();}cycleLinks();},500);
    setInterval(()=>{for(const [id,e] of running)void persistSession(id,e);},5000);
    window.addEventListener('pagehide',()=>{for(const [id,e] of running)void persistSession(id,e);});
    function inventory(){
        return virtualSwitch().ports.filter(p=>p.url&&p.link).map(p=>({ip:'virtual:'+p.id,name:p.id===1?'IPMS':p.id===2?'Integração':portItem(p)?.name||p.name,mac:'',evidence:'Link virtual ativo',ports:[p.url],findings:[]}));
    }
    function importProject(project){
        CBTLibrary.validate(project);const name=String(project.name||'Projeto').replace(/[^A-Za-z0-9_]/g,'_').slice(0,40)||'Projeto';
        const key=name+'_'+Date.now();projects[key]=clone(project);write('projects',projects);
        selector={state:'done',path:'web/'+key+'/projeto.json',key};
        return selector;
    }
    function selectFile(view) {
        // O seletor deve ser aberto no documento visível em resposta direta ao clique.
        selector={state:'pending'};
        if(view?.document){
            const input=view.document.createElement('input');input.type='file';input.accept='.json,application/json';input.style.display='none';view.document.body.appendChild(input);
            input.onchange=async()=>{try{if(!input.files[0])selector={state:'cancelled'};else importProject(JSON.parse(await input.files[0].text()));}catch(e){selector={state:'error',error:e.message};}finally{input.remove();}};
            input.addEventListener('cancel',()=>{selector={state:'cancelled'};input.remove();});input.click();
        }else selector={state:'error',error:'Use o seletor de projeto na janela principal da Integração.'};
        return {ok:true,state:selector.state};
    }
    function inspectProject(d){
        const key=d.path?.split('/').at(-2),project=projects[key];if(!project){
            const item=getItem(d.id);if(item&&item.webModel&&!String(d.path||'').startsWith('web/'))return {tech:'js',main:'browser-model.js',exe:'Navegador',cwd:'simuladores/'+item.webModel,args:['browser-model.js'],port:Number(d.port)||item.port,name:item.name,signals:item.signals,manifest:false};
            fail('Selecione o projeto.json exportado pelo Studio.');
        }
        return {tech:'js',main:'web/'+key+'/projeto.json',exe:'Navegador',cwd:'web/'+key,args:['web/'+key+'/projeto.json'],port:Number(d.port)||8093,name:project.name,signals:CBTLibrary.catalog(project),manifest:'web/'+key+'/projeto.json',projectKey:key};
    }
    async function modelAPI(id,path,method,q,remote=false){
        const e=running.get(id);
        if(path==='/api/state')return stateFor(id);
        if(path==='/api/telemetry')return telemetry(id);
        if(path.startsWith('/api/control/')&&method==='POST')return command(id,decodeURIComponent(path.slice(13)),remote);
        if(path==='/api/project'){
            const item=getItem(id),project=projects[item?.projectKey];if(!project)fail('Projeto visual não localizado.',404);return project;
        }
        if(path==='/api/history'||path==='/api/history.csv'){
            if(!e)fail('Simulador offline.',503);const rows=e.runtime.history?e.runtime.history():e.history;
            if(path.endsWith('.csv')){const keys=Object.keys(rows[0]||e.runtime.state()).filter(k=>typeof e.runtime.state()[k]!=='object');return {__text:[keys.join(';'),...rows.map(r=>keys.map(k=>r[k]??'').join(';'))].join('\r\n'),type:'text/csv'};}return rows;
        }
        if(path==='/api/sessions')return (await getSessions(id)).map(s=>({id:s.id,started:s.started,frames:s.frames.length}));
        if(path==='/api/replay'){const session=Number(q.get('session'));return (await getSessions(id)).find(s=>s.id===session)?.frames.slice(0,30000)||[];}
        if(path==='/api/dbviewer'){
            const all=await getSessions(id),sid=Number(q.get('session')||0),kind=q.get('kind'),term=(q.get('search')||'').toLowerCase(),page=Math.max(1,Number(q.get('page'))||1);
            const rows=all.filter(s=>!sid||s.id===sid).flatMap(s=>s.frames).filter(r=>(!kind||['all','0'].includes(kind)||r.kind===kind)&&JSON.stringify(r).toLowerCase().includes(term)).sort((a,b)=>b.ts-a.ts);
            return {db:'IndexedDB — CBT Web',page,total:rows.length,rows:rows.slice((page-1)*50,page*50).map(r=>({...r,snapshot:JSON.stringify(r.snapshot)}))};
        }
        fail('Rota do modelo não disponível: '+path,404);
    }
    async function dispatch({module,url,method='GET',body,model,via},view){
        const u=new URL(url,'https://cbt.virtual'),path=u.pathname,q=u.searchParams;let d={};if(body!==undefined&&body!==null&&body!==''){try{d=typeof body==='string'?JSON.parse(body):body;}catch{fail('Corpo JSON inválido.');}}
        if(module==='model'){
            const id=Number(model),port=Number(via);
            if(port){const target=gatewayPort(port);if(target!==id)fail('Porta não associada ao modelo.');}
            return modelAPI(id,path,method,q,!!port);
        }
        if(path.startsWith('/sim/')){const match=path.match(/^\/sim\/(\d+)(\/.*)$/);if(!match)fail('Rota inválida',404);return modelAPI(Number(match[1]),match[2],method,q);}
        if(path.startsWith('/proxy/')){
            const m=path.match(/^\/proxy\/(\d+)(\/.*)$/);if(!m)fail('Rota inválida',404);
            const port=Number(m[1]);try{const id=gatewayPort(port,module==='ipms'),data=await modelAPI(id,m[2],method,q,true);frameLog(port,method,m[2],'proxy',200,data);return data;}catch(e){frameLog(port,method,m[2],'proxy',e.status||400,{error:e.message});throw e;}
        }
        if(path==='/api/switch'){
            if(method==='POST'){powered=!!d.powered;write('power',powered);log('Switch virtual '+(powered?'ligado':'desligado'));}
            return virtualSwitch();
        }
        if(path==='/api/port/config'||path==='/api/port/cable'){
            if(!active.switch)fail('Inicie o Switch.');
            const p=ports.find(p=>p.id===Number(d.port));if(!p)fail('Porta inválida.');
            if(path.endsWith('/config')){
                const url=String(d.url||'');if(url){const a=new URL(url);if(!['http:','https:','tcp:'].includes(a.protocol)||a.username||a.password)fail('Use endereço lógico HTTP/HTTPS/TCP. Nenhuma conexão externa será feita.');}
                p.url=url;p.manual=true;
            }else p.cable_connected=!!d.connected;
            write('ports',ports);log('Porta virtual '+p.id+' configurada');return virtualSwitch();
        }
        if(path==='/api/telemetry'){const sw=virtualSwitch();return Object.fromEntries(sw.ports.filter(p=>p.link&&portItem(p)).map(p=>[p.id,telemetry(portItem(p).id)]));}
        if(path==='/registry')return config.simulators.filter(s=>s.enabled).map(s=>({id:s.id,name:s.name,ip:s.ip,port:s.port}));
        if(path==='/config')return {switch_url:'http://127.0.0.1:8100'};
        if(path==='/progress')return {phase:'Inventário virtual',done:lastInventory.length,total:lastInventory.length,nodes:lastInventory};
        if(path==='/scan'){lastInventory=inventory();return lastInventory;}
        if(path==='/cancel')return {ok:true};
        if(path==='/traffic')return {count:traffic.length,events:traffic.slice()};
        if(path==='/clear'){traffic=[];return {ok:true};}
        if(path==='/api/status')return {states:summaries(),resources:{system:{cpu:null,ram_used_mb:null,ram_total_mb:null},simulators:{cpu:null,ram_mb:null,count:running.size}}};
        if(path==='/api/config')return method==='POST'?updateConfig(d):clone(config);
        if(path==='/api/bc-ready')return {ready:running.has(1),running:running.has(1),starting:false};
        if(path==='/api/events')return {events:events.slice()};
        if(path==='/api/events/clear'){events=[];write('events',events);return {ok:true};}
        if(path==='/api/command'){
            if(!active.integracao)fail('Integração parada.');
            const id=Number(d.id), action=d.action;
            if(action==='run')create(id);else if(action==='stop')stop(id);else if(action==='run_all'){const rejected=[];for(const s of config.simulators.filter(x=>x.enabled)){try{create(s.id);}catch(e){rejected.push(fmt(s.id)+': '+e.message);}}if(rejected.length)return {ok:false,message:rejected.join('; ')};}else if(action==='stop_all'){for(const id of [...running.keys()])stop(id);}else fail('Ação inválida.');
            return {ok:true,message:'Comando concluído: '+action};
        }
        if(path==='/api/register-project'&&method==='POST'){
            const id=Array.from({length:9},(_,i)=>i+3).find(i=>!getItem(i));if(!id)fail('Cadastro cheio.');
            const info=importProject(d);let port=8090+id;while(config.simulators.some(s=>s.port===port))port++;
            const details=inspectProject({path:info.path,port});
            updateConfig({...config,simulators:[...config.simulators,{id,name:details.name||'Modelo '+id,ip:'127.0.0.1',port,enabled:true,technology:'js',studio:true,projectKey:details.projectKey,source:details.main,cwd:details.cwd,args:details.args,signals:details.signals}]});
            return {ok:true,id};
        }
        if(path==='/api/registry'){
            const id=Number(d.id);if(running.has(id))fail('Pare o simulador antes de alterar.');
            if(d.action==='delete'){config.simulators=config.simulators.filter(s=>s.id!==id);config.connections=config.connections.filter(l=>l.from!==id&&l.to!==id);}
            else if(d.action==='rename'){const next=Number(d.next);if(next<3||next>11||getItem(next)||id<=2)fail('ID inválido ou reservado.');const item=getItem(id);if(!item)fail('Cadastro ausente.');item.id=next;for(const l of config.connections){if(l.from===id)l.from=next;if(l.to===id)l.to=next;}}
            else fail('Operação de cadastro inválida.');saveCfg();return clone(config);
        }
        if(path==='/api/link-engine'){
            if(method==='POST'){if(d.enabled){if(!config.connections.length)fail('Cadastre ao menos uma conexão.');const dest=new Set();for(const l of config.connections){getLink(l);const k=l.to+':'+l.input;if(dest.has(k))fail('Entrada duplicada');dest.add(k);}}linkEnabled=!!d.enabled;if(linkEnabled)cycleLinks();else linkRows=config.connections.map(l=>({...l,status:'Desativado'}));}
            return {enabled:linkEnabled,links:linkRows};
        }
        if(path.startsWith('/api/communication/')){if(method==='POST'&&d.enabled)unavailable();return {enabled:false,port:9090+Number(path.split('/').pop()),active:null,error:'TCP físico não disponível no navegador.'};}
        if(['/api/select-main','/api/select-manifest','/api/select-exe'].includes(path))return selectFile(view);
        if(path==='/api/select-exe-status')return selector;
        if(path==='/api/inspect-main')return inspectProject(d);
        if(path==='/api/import-studio'){
            const item=getItem(d.id);if(!item||running.has(item.id))fail('Pare o simulador e selecione um cadastro.');
            // SIM01/02 preservar a física congelada; registrar modelos novos em ID >= 3.
            if(item.id<=2)fail('Os SIM 01 e 02 são os modelos congelados. Registre o modelo novo em SIM 03 ou superior.');
            const info=inspectProject(d);Object.assign(item,{projectKey:info.projectKey,source:info.main,cwd:info.cwd,args:info.args,signals:info.signals,name:info.name});saveCfg();return clone(config);
        }
        if(path==='/api/locate')return {paths:[]};
        if(path==='/api/migrate')fail('Use Importar configuração e selecione o arquivo JSON local.');
        fail('Rota Web não implementada: '+path,404);
    }
    function result(req,view){
        try{return Promise.resolve(dispatch(req,view)).then(x=>({status:200,data:x})).catch(e=>({status:e.status||400,data:{error:e.message}}));}
        catch(e){return Promise.resolve({status:e.status||400,data:{error:e.message}});}
    }
    function setModule(id,on){if(!Object.hasOwn(active,id))return;if(id==='integracao'&&!on){for(const id of [...running.keys()])stop(id);linkEnabled=false;}active[id]=on;log('Módulo '+id+' '+(on?'iniciado':'parado'));}
    function shutdown(){for(const id of Object.keys(active))setModule(id,false);}
    window.CBTBackend={session,active,setModule,shutdown,result,events:()=>events.slice(),importProject};
    const sameOrigin=e=>location.protocol==='file:'?e.origin==='null':e.origin===location.origin;
    window.addEventListener('message',async e=>{
        const m=e.data;if(!sameOrigin(e)||m?.cbt!==session||m.type!=='request'||!e.source)return;
        const response=await result(m.req,null);e.source.postMessage({cbt:session,type:'response',rid:m.rid,...response},location.protocol==='file:'?'*':location.origin);
    });
    if(typeof BroadcastChannel==='function'){const bc=new BroadcastChannel('cbt-r1-'+session);bc.onmessage=async e=>{const m=e.data;if(m?.type!=='request'||m.cbt!==session)return;bc.postMessage({cbt:session,type:'response',rid:m.rid,...await result(m.req,null)});};}
})();
