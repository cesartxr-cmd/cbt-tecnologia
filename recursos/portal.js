/* Interface de descoberta e lançamento, independente da implementação dos aplicativos. */
(() => {
    'use strict';
    const F=window.CBTFramework,$=id=>document.getElementById(id);
    const local=location.protocol==='file:',base=new URL('./',location.href);
    const repo=F.repoFromURL(location.href,window.CBT_CONFIG||{});
    let apps=[],source='',errors=[];
    const localKey='cbt.framework.catalogo.v2:'+location.pathname;
    const saved=()=>{try{return JSON.parse(localStorage.getItem(localKey)||'null');}catch{return null;}};
    const initial=()=>F.dedup((local&&saved())||window.CBT_CATALOGO||[]);
    function message(text){$('status').textContent=text;}
    function apply(result,mode){
        apps=result.apps;errors=result.errors||[];source=mode;
        $('count').textContent=apps.length+' '+(apps.length===1?'aplicativo':'aplicativos');
        $('issues').hidden=!errors.length;$('issueList').replaceChildren();
        for(const err of errors){const li=document.createElement('li');li.textContent=err;$('issueList').append(li);}
        const categories=[...new Set(apps.map(a=>a.categoria))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
        const old=$('category').value;$('category').replaceChildren(new Option('Todas as categorias',''));
        for(const c of categories)$('category').append(new Option(c,c));
        if(categories.includes(old))$('category').value=old;
        draw();
        $('save').disabled=mode==='catálogo de distribuição'&&!local;
    }
    function draw(){
        const q=$('search').value.toLowerCase().trim(),category=$('category').value;
        const list=apps.filter(a=>(!category||category===a.categoria)&&(!q||[a.nome,a.descricao,a.categoria,a.id].join(' ').toLowerCase().includes(q)));
        const grid=$('apps');grid.replaceChildren();
        for(const a of list){
            const card=document.createElement('a');card.className='app-card';card.href=F.path(a);card.title='Abrir '+a.nome;
            const icon=document.createElement('span');icon.className='app-icon';
            if(a.iconeArquivo){const img=document.createElement('img');img.src=F.path(a,'iconeArquivo');img.alt='';img.loading='lazy';img.onerror=()=>{icon.textContent=a.icone;};icon.append(img);}else icon.textContent=a.icone;
            const content=document.createElement('div');content.className='app-content';
            const name=document.createElement('strong');name.textContent=a.nome;
            const description=document.createElement('p');description.textContent=a.descricao;
            const meta=document.createElement('small');meta.textContent=a.categoria+(a.versao?' · '+a.versao:'');
            content.append(name,description,meta);card.append(icon,content);grid.append(card);
        }
        $('empty').hidden=!!list.length;
        $('empty').textContent=apps.length?'Nenhum aplicativo corresponde ao filtro.':'Nenhum aplicativo registrado. Adicione uma pasta com aplicativo.json.';
    }
    async function refresh(){
        if(local){$('folder').click();return;}
        if(!repo){apply(initial(),'catálogo de distribuição');message('Catálogo de distribuição. Para outro servidor estático, gere o catálogo a partir da pasta local.');return;}
        $('refresh').disabled=true;message('Procurando aplicativos no GitHub…');
        try{
            const r=await F.discoverGitHub(repo,fetch,base.href);
            // A árvore do repositório pode estar à frente da publicação Pages.
            if(!r.apps.length&&r.folders.length&&initial().apps.length)throw Error('Manifestos ainda não publicados ou indisponíveis.');
            apply(r,'GitHub');message('Catálogo atualizado pelo GitHub'+(r.errors.length?' · alguns manifestos foram ignorados.':'.'));
        }catch(e){
            apply(initial(),'catálogo de distribuição');message('Descoberta online indisponível. Exibindo o último catálogo distribuído. '+e.message);
        }finally{$('refresh').disabled=false;}
    }
    $('folder').onchange=async e=>{
        if(!e.target.files.length)return;
        $('refresh').disabled=true;message('Lendo manifestos da pasta local…');
        try{const r=await F.discoverLocal(e.target.files);apply(r,'pasta local');if(local)try{localStorage.setItem(localKey,JSON.stringify(r.apps));}catch{}message('Pasta local lida. '+r.apps.length+' aplicativo(s) registrado(s).');}
        catch(e){message(e.message);}finally{$('refresh').disabled=false;e.target.value='';}
    };
    $('search').oninput=draw;$('category').onchange=draw;$('refresh').onclick=refresh;
    $('save').onclick=()=>{
        const u=URL.createObjectURL(new Blob([F.snapshot(apps)],{type:'text/javascript;charset=utf-8'})),a=document.createElement('a');
        a.href=u;a.download='catalogo.js';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
        message('Catálogo gerado. Substitua recursos/catalogo.js se desejar manter a descoberta em modo local ou em outro servidor.');
    };
    $('refresh').textContent=local?'▣ Ler pasta aplicativos':'↻ Atualizar';
    apply(initial(), 'catálogo de distribuição');
    if(local)message('Catálogo local. Para detectar novas pastas ou remoções, clique em Ler pasta aplicativos.');
    else void refresh();
})();
