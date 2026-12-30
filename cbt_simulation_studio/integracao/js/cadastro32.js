// Editor modal: preserva argumentos originais até uma alteração explícita.
(() => {
    const block = $('configBlock');
    const dialog = document.createElement('dialog');
    dialog.id = 'configDialog32';
    document.body.append(dialog);
    dialog.append(block);
    const panel = block.querySelector('.panel');
    const advanced = document.createElement('details');
    advanced.innerHTML = '<summary>Configurações avançadas</summary>';
    const exeLabel = $('exe').closest('label');
    const argsLabel = $('args').closest('label');
    advanced.append(exeLabel, argsLabel);
    $('renameDirect').parentElement.remove();
    const basic = document.createElement('div');
    basic.className = 'configGrid32';
    basic.innerHTML = `<label>Identificador<select id="simId32"></select></label>
        <label>Tecnologia<select id="tech32"><option value="js">JavaScript / Web</option></select></label>
        <label>Arquivo / projeto Web<input id="main32"></label>
        <label>Endereço IP (local)<input id="ip32" value="127.0.0.1"></label>`;
    panel.prepend(basic);
    panel.insertBefore(advanced, $('save').parentElement);
    const cancel = document.createElement('button');
    cancel.textContent = 'CANCELAR';
    cancel.onclick = () => dialog.close();
    $('save').parentElement.prepend(cancel);
    let original, initialTech, initialMain, creating = false;
    let manifestPath = null;
    const technology = () => 'js';
    function loadMain(c) { return c.args?.[0] || 'server.js'; }
    window.openConfig32 = (draft = null) => {
        creating = !!draft; manifestPath = null;
        original = draft || cfg.find(c => c.id === selected);
        if (!original) return;
        original = JSON.parse(JSON.stringify(original));
        initialTech = technology(original);
        initialMain = loadMain(original, initialTech);
        $('tech32').value = initialTech;
        $('main32').value = initialMain;
        $('name').value = original.name;
        $('exe').value = original.exe;
        $('args').value = JSON.stringify(original.args || []);
        $('port').value = original.port || 0;
        $('ip32').value = original.ip || '127.0.0.1';
        $('enabled').checked = !!original.enabled;
        $('simId32').replaceChildren(...Array.from({length:11}, (_,i)=>i+1).filter(i=>i===original.id || (original.id!==1 && i!==1 && !cfg.some(c=>c.id===i))).map(i=>new Option(id(i),i)));
        $('simId32').value = original.id;
        $('detailTitle').textContent = 'Configuração — '+id(original.id);
        advanced.open = false;
        block.hidden = false;
        if (document.fullscreenElement) document.exitFullscreen().then(()=>dialog.showModal());
        else dialog.showModal();
    };
    dialog.addEventListener('close',()=>{block.hidden=true;});
    // O cadastro só é persistido após confirmação do formulário.
    $('register').onclick = async () => {
        try {
            const data = await api('config'); cfg=data.simulators; links=data.connections||[];
            const free=Array.from({length:10},(_,i)=>i+2).find(i=>!cfg.some(c=>c.id===i));
            if(!free) throw Error('Todos os identificadores estão ocupados.');
            openConfig32({id:free,name:'',exe:'',args:[],port:8090+free,enabled:true,technology:'js'});
        } catch(e){alert(e.message);}
    };
    const browse=document.createElement('button'); browse.type='button'; browse.textContent='IMPORTAR PROJETO JSON...';
    $('main32').after(browse);
    browse.onclick=async()=>{
        browse.disabled=true;
        try {
            await api('select-main','POST',{});
            let result;
            for(let i=0;i<240;i++){
                await new Promise(r=>setTimeout(r,500)); result=await api('select-exe-status');
                if(result.state!=='pending')break;
            }
            if(result?.error)throw Error(result.error);
            if(!result?.path)return;
            const info=await api('inspect-main','POST',{path:result.path,port:Number($('port').value)});
            manifestPath=info.manifest||null;
            $('tech32').value=info.tech; $('main32').value=info.main;
            $('exe').value=info.exe; $('args').value=JSON.stringify(info.args);
            $('port').value=info.port; if(!$('name').value.trim()||manifestPath)$('name').value=info.name;
            $('enabled').checked=true; initialTech=info.tech; initialMain=info.main;
        }catch(e){alert(e.message+' — informe o caminho completo manualmente, se necessário.');}
        finally{browse.disabled=false;}
    };
    $('main32').oninput = () => { manifestPath=null; };
    $('save').onclick = async () => {
        const next = Number($('simId32').value), port = Number($('port').value), tech = $('tech32').value;
        if (!Number.isInteger(port) || port<0 || port>65535 || (port && cfg.some(c=>c.id!==original.id && c.port===port))) return alert('Porta inválida ou já utilizada.');
        let args, exe = $('exe').value.trim();
        try {
            args = JSON.parse($('args').value);
            if (!Array.isArray(args)) throw Error('Argumentos inválidos');
            const main = $('main32').value.trim();
            if (tech!==initialTech || main!==initialMain || (creating && !exe)) {
                exe = exe || 'node.exe';
                args = [main,...(args.length>1?args.slice(1):['--port',String(port)])];
            }
            if (port!==original.port) {
                const pos=args.indexOf('--port');
                if(pos>=0) args[pos+1]=String(port);
                else if(tech==='js' && args.length===2 && /^\d+$/.test(args[1])) args[1]=String(port);
            }
            if (!main && !exe) throw Error('Informe o arquivo principal.');
            if (!port && $('enabled').checked) throw Error('Informe a porta HTTP do simulador.');
            if (!$('name').value.trim()) throw Error('Informe o nome do equipamento.');
            if (!creating && (states[original.id]?.running || states[original.id]?.online)) throw Error('Pare o simulador antes de salvar alterações.');
            let entry={...original,name:$('name').value.trim()||original.name,ip:$('ip32').value.trim(),exe,args,port,enabled:$('enabled').checked};
            if(creating || manifestPath || main!==loadMain(original,technology(original))) {
                const info=await api('inspect-main','POST',{path:manifestPath||main||exe,port,id:next,tech,exe,args});
                entry={...entry,exe:info.exe,args:info.args,cwd:info.cwd,studio:true,technology:info.tech};
                if(info.signals)entry.signals=info.signals;
            }
            if(creating){
                if(cfg.some(c=>c.id===next))throw Error('Identificador ocupado.');
                entry.id=next; await commitRegistry([...cfg,entry],links);
                dialog.close();openTab('sim'+next);return;
            }
            if(next!==original.id) {
                if(!confirm('Alterar identificador e mover a pasta do simulador?')) return;
                const d=await api('registry','POST',{action:'rename',id:original.id,next});
                cfg=d.simulators; links=d.connections; selected=next;
                const moved=cfg.find(c=>c.id===next);
                entry={...moved,...entry,id:next,exe:exe===original.exe?moved.exe:exe,cwd:moved.cwd};
                original=JSON.parse(JSON.stringify(moved));
                refreshRegistry(); persist();
            }
            await commitRegistry(cfg.map(c=>c.id===next?entry:c),links);
            dialog.close(); openTab('sim'+next);
        } catch(e) { alert(e.message); window.synced=false; }
    };
    const oldRows = $('rows').onclick;
    $('rows').onclick = e => {
        const b=e.target.closest('button');
        if(b && ['detail','rename'].includes(b.dataset.action)) {
            openTab('sim'+b.dataset.id); window.openConfig32();
        } else oldRows(e);
    };
})();
