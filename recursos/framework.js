/* CBT Tecnologia — framework genérico. Nenhuma lista de produtos no código. */
(function(root){
    'use strict';
    const FORMAT='cbt.app/1', MANIFEST='aplicativo.json', DIR='aplicativos';
    const cleanSegment=s=>typeof s==='string'&&s.length>0&&s.length<=150&&s.trim()===s&&s!=='.'&&s!=='..'&&!/[\\/:?#%\x00-\x1f\x7f]/.test(s);
    function relativePath(s){return typeof s==='string'&&s.length<=350&&s.split('/').every(cleanSegment);}
    function validate(folder,m){
        if(!cleanSegment(folder)||!m||m.schema!==FORMAT)throw Error('Manifesto inválido ou versão de formato não suportada.');
        if(typeof m.id!=='string'||!/^[-a-z0-9_]{1,80}$/.test(m.id))throw Error('ID inválido.');
        if(typeof m.nome!=='string'||!m.nome.trim()||m.nome.length>120)throw Error('Nome obrigatório.');
        if(!relativePath(m.entrada)||!/\.html?$/i.test(m.entrada))throw Error('Entrada deve ser um HTML relativo dentro do aplicativo.');
        if(m.iconeArquivo&&(!relativePath(m.iconeArquivo)||!/\.(png|jpg|jpeg|webp|svg|ico|gif)$/i.test(m.iconeArquivo)))throw Error('Arquivo de ícone inválido.');
        const string=(s,n)=>typeof s==='string'?s.slice(0,n):'';
        return {pasta:folder,schema:FORMAT,id:m.id,nome:m.nome.trim(),versao:string(m.versao,40),entrada:m.entrada,icone:string(m.icone,12)||'▣',iconeArquivo:m.iconeArquivo||'',descricao:string(m.descricao,300),categoria:string(m.categoria,80)||'Aplicativos',ordem:Number.isFinite(m.ordem)?m.ordem:1000};
    }
    function path(a,field='entrada'){return DIR+'/'+encodeURIComponent(a.pasta)+'/'+a[field].split('/').map(encodeURIComponent).join('/');}
    function dedup(rows){
        const out=[],ids=new Set(),folders=new Set(),errors=[];
        for(const row of rows){try{
            const a=validate(row.pasta,row);
            if(ids.has(a.id)||folders.has(a.pasta))throw Error('ID ou pasta duplicada.');
            ids.add(a.id);folders.add(a.pasta);out.push(a);
        }catch(e){errors.push((row?.pasta||'Manifesto')+': '+e.message);}}
        out.sort((a,b)=>a.ordem-b.ordem||a.nome.localeCompare(b.nome,'pt-BR'));
        return {apps:out,errors};
    }
    function repoFromURL(url,config={}){
        if(config.github?.owner&&config.github?.repo)return {owner:config.github.owner,repo:config.github.repo,ref:config.github.ref};
        const u=new URL(url),match=u.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
        if(!match)return null;
        const parts=u.pathname.split('/').filter(Boolean),first=parts[0]||'';
        return {owner:match[1],repo:parts.length&& !first.endsWith('.html')?decodeURIComponent(first):match[1]+'.github.io'};
    }
    async function discoverGitHub(repo,fetcher,base){
        const url='https://api.github.com/repos/'+encodeURIComponent(repo.owner)+'/'+encodeURIComponent(repo.repo)+'/contents/'+DIR+(repo.ref?'?ref='+encodeURIComponent(repo.ref):'');
        const list=await fetcher(url,{cache:'no-store'});
        if(!list.ok)throw Error('GitHub API: HTTP '+list.status);
        const data=await list.json();
        if(!Array.isArray(data))throw Error('A pasta de aplicativos não foi encontrada.');
        const folders=data.filter(x=>x.type==='dir'&&cleanSegment(x.name)).map(x=>x.name);
        const rows=[],errors=[];
        // Manifestos são lidos no próprio Pages; sem dependência de raw.githubusercontent.
        for(let i=0;i<folders.length;i+=8){
            const results=await Promise.all(folders.slice(i,i+8).map(async folder=>{
                try{
                    const u=new URL(DIR+'/'+encodeURIComponent(folder)+'/'+MANIFEST,base);
                    const res=await fetcher(u.href,{cache:'no-store'});
                    if(res.status===404)return null;
                    if(!res.ok)throw Error('HTTP '+res.status);
                    const m=await res.json();if(!m.iconeArquivo)delete m.iconeArquivo;
                    return validate(folder,m);
                }catch(e){errors.push(folder+': '+e.message);return null;}
            }));
            rows.push(...results.filter(Boolean));
        }
        const d=dedup(rows.map(a=>({...a,...(a.iconeArquivo?{}:{iconeArquivo:undefined})})));
        return {apps:d.apps,errors:errors.concat(d.errors),folders};
    }
    async function discoverLocal(files){
        const map=new Map(),manifests=[],errors=[];
        for(const file of Array.from(files)){
            const p=(file.webkitRelativePath||'').split('/');
            const i=p.indexOf(DIR);
            if(i<0||p.length<i+3)continue;
            const key=p.slice(i+1).join('/');
            map.set(key,file);
            if(p.length===i+3&&p.at(-1)===MANIFEST)manifests.push({folder:p[i+1],file});
        }
        if(!map.size)throw Error('Selecione a pasta aplicativos desta instalação.');
        const rows=[];
        for(const {folder,file} of manifests){
            try{
                const m=JSON.parse(await file.text()),a=validate(folder,m);
                if(!map.has(folder+'/'+a.entrada))throw Error('Arquivo de entrada não encontrado.');
                if(a.iconeArquivo&&!map.has(folder+'/'+a.iconeArquivo))throw Error('Arquivo de ícone não encontrado.');
                rows.push({...a,iconeArquivo:a.iconeArquivo||undefined});
            }catch(e){errors.push(folder+': '+e.message);}
        }
        const d=dedup(rows);return {apps:d.apps,errors:errors.concat(d.errors)};
    }
    function snapshot(apps){return 'window.CBT_CATALOGO = '+JSON.stringify(apps.map(a=>({...a,iconeArquivo:a.iconeArquivo||undefined})),null,2)+';\n';}
    root.CBTFramework={validate,path,dedup,repoFromURL,discoverGitHub,discoverLocal,snapshot};
})(globalThis);
