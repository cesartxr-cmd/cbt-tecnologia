// Barra única para todos os simuladores cadastrados.
(() => {
    const panel = $('bcPanel'), frame = $('bcFrame'), head = panel.querySelector('.bc-head');
    const title = head.querySelector('strong'), notice = $('bcNotice');
    const config = $('configBlock');
    $('studioPanel').hidden = true;
    $('genericTelemetry').hidden = true;
    const controls = [];
    function icon(symbol, label, action) {
        const b = document.createElement('button');
        b.textContent = symbol; b.title = label; b.setAttribute('aria-label', label);
        b.onclick = action; return b;
    }
    const legacy = $('toggleConfig');
    legacy.hidden=true;
    // Grupos fixos: o comprimento do título e do estado não desloca os botões.
    const group = (name) => {
        const el = document.createElement('div');
        el.className = 'cbt-head-' + name;
        return el;
    };
    const process = group('process'), actions = group('actions');
    head.replaceChildren(title, process, actions, legacy);
    process.append(notice);
    process.append(icon('▶', 'Rodar processo', () => command('run', selected)));
    process.append(icon('■', 'Parar processo', () => command('stop', selected)));
    const base = () => '/sim/' + selected + '/';
    async function control(cmd) {
        try {
            const response = await fetch(base()+'api/control/'+cmd, {method:'POST'});
            if (!response.ok) throw Error(await response.text());
            refresh();
        } catch (e) { alert(e.message); }
    }
    for (const [symbol,label,cmd] of [['LOCAL','Controle local','mode/local'],['REMOTO','Controle remoto','mode/remote'],['▷','Iniciar modelo','start'],['Ⅱ','Pausar modelo','pause'],['↻','Reset','reset']]) {
        const button = icon(symbol,label,()=>{if(cmd!=='reset'||confirm('Reiniciar modelo?'))control(cmd);});
        button.dataset.cmd=cmd;
        if(cmd.startsWith('mode/'))button.setAttribute('aria-pressed','false');
        controls.push(button); actions.append(button);
    }
    actions.append(icon('⛶','Tela cheia',()=> (document.fullscreenElement ? document.exitFullscreen() : panel.requestFullscreen()).catch(e=>alert(e.message))));
    actions.append(icon('⚙','Configuração',()=>{window.openConfig32();}));
    actions.append(icon('↗','Abrir IHM independente',()=>{const c=cfg.find(x=>x.id===selected);if(c?.port)window.open(CBTModelURL(c.id), '_blank','noopener');}));
    actions.append(icon('⇧','Importar simulador',importStudio));
    const disclosure=document.createElement('button');
    disclosure.textContent='▾ Configuração do executável';
    panel.after(disclosure); disclosure.onclick=()=>window.openConfig32();
    $('runOne').hidden=true; $('stopOne').hidden=true;
    // Mantém a IHM carregada durante a sondagem e evita duplicação de barras.
    frame.addEventListener('load',()=>{
        try {
            const d=frame.contentDocument;
            if (!d || !d.head) return;
            const style=d.createElement('style');
            style.textContent='#cbtMode, body > header, .control-row > .top{display:none!important} .diagram-page .expanded-scroll{min-height:240px!important} .diagram-page .expanded-scroll svg{min-height:240px!important}'; d.head.append(style);
        } catch (_) { /* IHM externa pode restringir acesso ao documento. */ }
    });
    // Indicação exclusiva e baseada na resposta real do modelo.
    function setMode(mode) {
        controls.filter(b=>b.dataset.cmd.startsWith('mode/')).forEach(b=>{
            b.setAttribute('aria-pressed',String(b.dataset.cmd==='mode/'+mode));
        });
    }
    let pending=false;
    async function refresh(){
        if(pending||$('details').hidden)return;
        const target=selected, c=cfg.find(x=>x.id===target); if(!c)return;
        pending=true;
        try {
            const response=await fetch(base()+'api/state',{signal:AbortSignal.timeout(3500)});
            if(!response.ok)throw Error('Offline');
            const state=await response.json(); if(target!==selected)return;
            // Normaliza os dois formatos de telemetria sem alterar os modelos.
            const active = typeof state.simulation === 'boolean' ? state.simulation : state.running;
            notice.textContent = 'ONLINE | '+(c.ip||'127.0.0.1')+':' + c.port;
            notice.title = typeof active === 'boolean' ? (active ? 'MODELO ATIVO' : 'MODELO PARADO') : 'Estado do modelo não informado'; setMode(state.mode);
            controls.forEach((b,i)=>{b.disabled=i>1&&state.mode==='remote';});
            const url=CBTModelURL(target,'engineering=1');
            if(frame.getAttribute('src')!==url)frame.src=url;
            frame.hidden=false;
            frame.title=id(target)+' — '+c.name;
        } catch(e){if(target===selected){notice.textContent='OFFLINE | '+(c.ip||'127.0.0.1')+':'+c.port;notice.title='Sem comunicação';setMode(null);frame.hidden=true;controls.forEach(b=>b.disabled=true);}}
        finally{pending=false;}
    }
    refreshBC=refresh; refreshStudio=()=>{};
    renderDetail=function(){
        const c=cfg.find(x=>x.id===selected);if(!c)return;
        title.textContent=id(selected)+' — '+c.name;
        panel.hidden=false;panel.classList.remove('configuring');
        config.hidden=true; $('studioPanel').hidden=true;$('genericTelemetry').hidden=true;
        $('detailTitle').textContent=id(selected)+' — CONFIGURAÇÃO DO EXECUTÁVEL';
        $('name').value=c.name;$('exe').value=c.exe;$('args').value=JSON.stringify(c.args||[]);$('port').value=c.port||0;$('enabled').checked=!!c.enabled;
        frame.hidden=true;setMode(null);controls.forEach(b=>b.disabled=true);refresh();
    };
    const originalOpen = openTab;
    openTab = function(tab) { originalOpen(tab); disclosure.hidden = true; };
    disclosure.hidden = true;
    setInterval(refresh,900);
})();
