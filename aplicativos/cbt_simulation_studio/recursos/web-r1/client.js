/* Transporte Web CBT: nenhuma requisição a endereços IP virtuais. */
(() => {
    'use strict';
    const params = new URLSearchParams(location.search);
    const session = params.get('session');
    const path = location.pathname;
    const module = path.includes('/simuladores/') ? 'model' : path.includes('/ipms/') ? 'ipms' : path.includes('/switch/') ? 'switch' : path.includes('/rede/') ? 'rede' : 'integracao';
    const model = Number(params.get('model') || path.match(/SIM_0?(\d+)/)?.[1] || 0);
    const via = Number(params.get('via') || 0);
    window.CBTModelURL = (id, extra='') => {
        const u = new URL('../simuladores/'+(Number(id)<=2?'SIM_'+String(id).padStart(2,'0'):'visual')+'/index.html',location.href);
        const p=new URLSearchParams(extra);if(session)p.set('session',session);p.set('model',id);u.search=p.toString();return u.href;
    };
    if(!session) {
        if(module!=='model') location.replace('../index.html');
        return;
    }
    const original = window.fetch.bind(window);
    const pending = new Map();
    let sequence=0, channel=null;
    const onResponse = m => {
        if(m?.cbt!==session || m.type!=='response')return;
        const f=pending.get(m.rid);if(f){pending.delete(m.rid);f(m);}
    };
    window.addEventListener('message', e=>onResponse(e.data));
    try {channel=new BroadcastChannel('cbt-r1-'+session);channel.onmessage=e=>onResponse(e.data);}catch{}
    function rpc(req) {
        try {if(window.top.CBTBackend?.session===session)return window.top.CBTBackend.result(req,window);}catch{}
        return new Promise(resolve=>{
            const rid=Date.now()+'-'+Math.random()+'-'+(++sequence);
            pending.set(rid,resolve);
            const m={cbt:session,type:'request',rid,req};
            if(window.top!==window)window.top.postMessage(m,location.protocol==='file:'?'*':location.origin);
            else if(channel)channel.postMessage(m);
            setTimeout(()=>{if(pending.delete(rid))resolve({status:503,data:{error:'Sessão Web indisponível. Abra o ambiente principal.'}});},5000);
        });
    }
    window.fetch = (input, init={}) => {
        const s=typeof input==='string'?input:input instanceof URL?input.href:input.url;
        const u=new URL(s,'https://cbt.virtual/');
        if(!/^\/(api\/|sim\/|proxy\/|registry$|config$|progress$|scan$|cancel$|traffic$|clear$)/.test(u.pathname))return original(input,init);
        const method=(init.method||input.method||'GET').toUpperCase();
        return rpc({module,url:u.pathname+u.search,method,body:init.body,model,via}).then(({status,data})=>{
            const plain=typeof data?.__text==='string';
            return new Response(plain?data.__text:JSON.stringify(data??null),{status,headers:{'Content-Type':plain?data.type||'text/plain':'application/json'}});
        });
    };
    document.addEventListener('DOMContentLoaded',()=>{
        if(module==='model')document.querySelectorAll('a[href="api/history.csv"]').forEach(a=>a.onclick=async e=>{
            e.preventDefault();const r=await fetch('api/history.csv');if(!r.ok){alert('Histórico indisponível.');return;}
            const url=URL.createObjectURL(await r.blob()), link=document.createElement('a');link.href=url;link.download='SIM_'+model+'_historico.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
        });
        if(module==='integracao'){
            const anchor=document.getElementById('register')||document.getElementById('tabs')||document.querySelector('header');
            if(anchor){
                const b=document.createElement('button');b.textContent='Importar projeto JSON';b.title='Registrar modelo visual exportado do Studio';b.type='button';
                const f=document.createElement('input');f.type='file';f.accept='.json';f.hidden=true;
                anchor.after(b,f);b.onclick=()=>f.click();f.onchange=async()=>{
                    try{const data=JSON.parse(await f.files[0].text());const r=await fetch('/api/register-project',{method:'POST',body:JSON.stringify(data)});const j=await r.json();if(!r.ok)throw Error(j.error);alert('Projeto registrado: SIM '+j.id);location.reload();}catch(e){alert(e.message);}finally{f.value='';}
                };
            }
        }
    });
})();
