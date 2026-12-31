/* Portal original: ciclo de vida das aplicações no navegador. */
(() => {
    const $=id=>document.getElementById(id);
    const studio=(window.CBT_SIMULATION_KIND ? window.CBT_SIMULATION_KIND==='studio' : location.pathname.includes('cbt_simulation_studio')), backend=window.CBTBackend;
    const modules=[['integracao','Integração','integracao/index.html'],...(studio?[['studio','Projeto','projeto/index.html'],['rede','Rede','rede/index.html']]:[]),['switch','Switch','switch/index.html'],['ipms','IPMS','ipms/index.html'],['help','AJUDA','ajuda.html']];
    let selected=modules[0], loaded='';
    const url=()=>{const u=new URL(selected[2],location.href);u.searchParams.set('session',backend.session);return u.href;};
    function render(){
        const id=selected[0], on=id==='help'||backend.active[id];
        $('module').textContent=selected[1];
        $('status').textContent=on?'ONLINE':'PARADO';$('status').classList.toggle('online',on);
        $('start').disabled=on;$('stop').disabled=!on||id==='help';$('popout').disabled=!on;
        $('nav').querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.module===id));
        $('welcome').hidden=on;$('view').hidden=!on;
        if(on&&loaded!==id){$('view').src=url();loaded=id;}
        if(!on){$('view').removeAttribute('src');loaded='';$('heading').textContent=selected[1];$('message').textContent='Módulo parado. Use ▶ para iniciar.';}
    }
    for(const m of modules){const b=document.createElement('button');b.textContent=m[1];b.dataset.module=m[0];b.onclick=()=>{selected=m;if(m[0]!=='help'&&!backend.active[m[0]])backend.setModule(m[0],true);$('log').hidden=true;render();};$('nav').append(b);}
    $('start').onclick=()=>{backend.setModule(selected[0],true);render();};
    $('stop').onclick=()=>{backend.setModule(selected[0],false);render();};
    $('diagnostic').onclick=()=>{$('log').hidden=!$('log').hidden;$('log').textContent='Comunicação virtual — sem medição de CPU/RAM do sistema.\n'+backend.events().slice(-30).map(e=>e.join(' | ')).join('\n');};
    $('popout').onclick=()=>window.open(url(),'_blank');
    $('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>document.body.classList.toggle('full'));else document.body.classList.toggle('full');};
    $('shutdown').onclick=()=>{if(confirm('Encerrar todos os módulos e simuladores?')){backend.shutdown();selected=modules[0];render();}};
    render();
})();
