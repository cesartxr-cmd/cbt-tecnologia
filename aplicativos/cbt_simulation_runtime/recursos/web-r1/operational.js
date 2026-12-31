/* IHM publicada: controla somente a API do runtime, sem equações no navegador. */
(function () {
    'use strict';
    const project = CBT_PROJECT, svg = document.getElementById('diagram');
    const params = new URLSearchParams(location.search);
    const animator = CBTDraw.createRotorAnimator(svg);
    let state = null, reading = null, busy = false;
    const profileMetrics=document.getElementById('profileMetrics'), inputPanel=document.getElementById('profileInputs');
    if (inputPanel) {
        // Os parâmetros dos equipamentos estão em seus menus contextuais.
        const b = document.createElement('button');
        b.textContent = 'Ritmo (×)';
        b.onclick = () => {
            if (!state) return;
            const v = prompt('Ritmo (×)',String(state.speed ?? ''));
            if (v !== null && v.trim()) command('speed/'+Number(v));
        };
        inputPanel.append(b);
    }
    const objectMenu = CBTObjectMenu.attach(svg,{
        getProject:()=>project,
        getState:()=>state,
        available:()=>!busy,
        send:(key,value)=>command(key+'/'+value)
    });
    const viewport = CBTViewport.attach(svg,{
        minus:document.getElementById('zoomOut'),
        plus:document.getElementById('zoomIn'),
        level:document.getElementById('zoomLevel')
    });
    viewport.reset(CBTDraw.bounds(project));
    if (params.get('embedded') === '1' || params.get('engineering') === '1') {
        document.getElementById('simulationControls').hidden = true;
    }

    function render(next) {
        state = next;
        CBTDraw.updateOperational(svg,project,state);
        objectMenu.update();
        animator.sync(state);
        document.getElementById('status').textContent = (state.running?'EM EXECUÇÃO':'PAUSADO')+' · '+Number(state.time_s || 0).toFixed(1)+' s';
        if (state.runtime_error || state.fault) document.getElementById('message').textContent = state.runtime_error || (project.profile==='motorcc'?'Proteção de corrente atuada. Reinicie para rearmar.':'Falha: '+state.fault);
        if(profileMetrics) {
            const metrics=project.profile==='bc'?[['DG1','rpm','rpm'],['DG2','dg2_rpm','rpm'],['DGE','dge_rpm','rpm'],['Barramento','voltage','V'],['Carga','power','kW']]:[['Corrente','current','A'],['Rotação','rpm','rpm'],['Torque','torque','N·m'],['FCEM','emf','V']];
            profileMetrics.textContent=metrics.map(([l,k,u])=>l+': '+CBTDraw.num(state[k])+' '+u).join('   ·   ');
        }
        for (const b of document.querySelectorAll('[data-cmd^="mode/"]')) {
            b.setAttribute('aria-pressed',String(b.dataset.cmd === 'mode/'+state.mode));
        }
    }
    async function command(cmd) {
        if (busy || !state) return;
        busy = true;
        objectMenu.update();
        reading?.abort(); // Evita apresentar uma leitura antiga após a manobra.
        try {
            const r = await fetch('api/control/'+cmd,{method:'POST',signal:AbortSignal.timeout(4000)});
            const j = await r.json();
            if (!r.ok) throw Error(j.error || 'Comando recusado');
            document.getElementById('message').textContent = '';
            render(j);
        } catch(e) {
            document.getElementById('message').textContent = e.message;
        } finally {
            busy = false;
            objectMenu.update();
            refresh();
        }
    }
    for (const b of document.querySelectorAll('[data-cmd]')) b.onclick=()=>command(b.dataset.cmd);
    async function refresh() {
        if (reading || busy) return;
        const controller = new AbortController();
        reading = controller;
        try {
            const r = await fetch('api/state',{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(3000)])});
            if (!r.ok) throw Error('Offline');
            const next = await r.json();
            if (!controller.signal.aborted) render(next);
        } catch(e) {
            if (!controller.signal.aborted) {
                state = null; objectMenu.close(); animator.freeze();
                document.getElementById('status').textContent='OFFLINE';
            }
        } finally {
            if (reading === controller) reading = null;
        }
    }
    refresh();
    setInterval(refresh,350);
})();
