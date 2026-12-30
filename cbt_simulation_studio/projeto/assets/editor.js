'use strict';
// Controlador do ambiente visual. O JSON é a fonte de verdade; o servidor
// gera os fontes e preserva o runtime de comunicação original.
const $ = id => document.getElementById(id);
const lib = CBTLibrary, draw = CBTDraw;
const clone = value => JSON.parse(JSON.stringify(value));
const snap = x => Math.round(x / 10) * 10;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const generated = new Set(['projeto.json','model.js','library.js','engine.js','profiles.js','draw.js','ihm.js','index.html','style.css','signals.json']);
let projectName='', installed=false, project=null, tab='visual', files=[], file='', sourceSaved='';
let selected=[], selectedWire=null, selectedBoard=null, armed=null, tool='select', clipboard=null, undoStack=[], redoStack=[];
let dirty=false, revision=0, saving=null, saveTimer, busy=false, toastTimer, drag=null;
let view=[0,0,960,640], baseWidth=960;
let pendingBoardRect=null, confirmRedraw='';
let model=null, running=false, elapsed=0, history=[], previewState={}, testTimer=null;
let testAutoStart=false, testAnimator=null;

async function api(path, body) {
    return CBTWebAPI.request(path,body);
}
function notify(message) {
    $('toast').textContent=message; $('toast').hidden=false; clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').hidden=true,4600);
}
function status(message, modified=false) {
    $('status').textContent=message; $('status').classList.toggle('dirty',modified);
}
function guarded(fn) {
    if(busy)return;
    busy=true; $('projects').disabled=true; $('new').disabled=true;
    Promise.resolve().then(fn).catch(e=>notify(e.message)).finally(()=>{
        busy=false;$('projects').disabled=false;$('new').disabled=false;
    });
}
function draftKey(){return 'CBT.visual.draft.'+projectName;}
function draftStore(){
    try{localStorage.setItem(draftKey(),JSON.stringify(project));}catch{}
}
function changed(previous) {
    if(!project)return;
    if(previous) {undoStack.push(previous); if(undoStack.length>60)undoStack.shift();redoStack=[];}
    dirty=true; revision++; draftStore(); status('Alterado · geração pendente',true);
    clearTimeout(saveTimer); saveTimer=setTimeout(()=>saveVisual().catch(e=>status('Não salvo: '+e.message,true)),700);
    renderDesign(); renderInspector();
}
async function saveVisual(){
    if(!project)return;
    clearTimeout(saveTimer);
    if(saving){await saving;if(dirty)return saveVisual();return;}
    if(!dirty)return;
    const name=projectName, current=revision, data=clone(project);
    status('Gerando JavaScript…',true);
    saving=(async()=>{
        const response=JSON.parse(await api((installed?'/visualinstalled/':'/visual/')+name,data));
        if(projectName===name&&revision===current){
            dirty=false; status('Salvo · JavaScript atualizado');
            try{localStorage.removeItem(draftKey());}catch{}
        }
        return response;
    })();
    try{return await saving;}finally{saving=null;}
}
async function flush(){
    if(saving)await saving;
    if(dirty)await saveVisual();
    if(file&&tab==='code'&&$('source').value!==sourceSaved){
        if(!confirm('Salvar as alterações no código antes de continuar?'))throw Error('Operação cancelada');
        await saveCode();
    }
}
function optionList(el, items){el.replaceChildren(...items.map(([v,label])=>new Option(label,v)));}
async function listProjects(){
    const names=(await api('/projects')).trim().split('\n').filter(Boolean);
    optionList($('projects'),[['SIM_01','SIM 01 — BC (visual)'],['SIM_02','SIM 02 — Motor CC (visual)'],...names.map(n=>['project:'+n,n])]);
}
async function openProject(value){
    stopTest(); await flush();
    const name=value.startsWith('project:')?value.slice(8):value, local=!value.startsWith('project:');
    const nextFiles=JSON.parse(await api((local?'/sources/':'/projectfiles/')+name));
    const next=(nextFiles.includes('projeto.json'))?JSON.parse(await api((local?'/visualinstalled/':'/visual/')+name)):null;
    if(next)lib.validate(next);
    projectName=name;installed=local;project=next;files=nextFiles;
    selected=[];selectedWire=null;selectedBoard=null;armed=null;undoStack=[];redoStack=[];dirty=false;file='';sourceSaved='';$('source').value='';
    $('projects').value=value;
    $('port').value=local?8090+Number(name.slice(-2)):8093;
    if(files.includes('framework.json')){
        try{const manifest=JSON.parse(await api(sourceRoute('framework.json')));if(Number.isInteger(manifest.port))$('port').value=manifest.port;}catch{}
    }
    let restored=false;
    if(project){
        try{
            const draft=localStorage.getItem(draftKey());
            if(draft){
                const data=lib.validate(JSON.parse(draft));
                if(data.name===name&&JSON.stringify(data)!==JSON.stringify(project)&&confirm('Existe um rascunho visual não salvo. Restaurar?')){
                    project=data;restored=true;
                }else localStorage.removeItem(draftKey());
            }
        }catch{}
    }
    $('exportJSON').disabled=!project;
    status(project?'Projeto visual · salvo':'Simulador legado · preservado');
    $('legacy').hidden=!!project;$('workbench').hidden=!project;$('testLegacy').hidden=!!project;$('testBench').hidden=!project;
    $('result').textContent='';$('downloadArea').hidden=true;
    await showTab('visual',true);
    if(project){renderPalette();fitView();renderInspector();if(restored)changed();}
}
function sourceRoute(f){return (installed?'/source/':'/projectfile/')+projectName+'/'+f.split('/').map(encodeURIComponent).join('/');}
async function showTab(next,force=false){
    if(!force)await flush();
    stopTest();
    tab=next;
    for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('active',b.dataset.tab===next);
    for(const pane of document.querySelectorAll('.pane'))pane.hidden=pane.id!==next;
    if(next==='visual'&&project){renderDesign();renderInspector();}
    if(next==='code'){
        files=JSON.parse(await api((installed?'/sources/':'/projectfiles/')+projectName));
        optionList($('fileChoice'),files.map(f=>[f,f+(project&&generated.has(f)?'  · gerado':'')]));
        await readCode(files.includes('model.js')?'model.js':files[0]);
    }
    if(next==='test'&&project)initTest();
}
async function readCode(f){
    if(!f)return;
    const text=await api(sourceRoute(f));file=f;sourceSaved=text;$('fileChoice').value=f;$('source').value=text;
    const ro=!!project&&generated.has(f);
    $('source').readOnly=ro;$('saveCode').disabled=ro;$('importCode').disabled=ro;
    $('codeHint').textContent=ro?'Gerado automaticamente · somente leitura · use custom.js para extensões.':'Arquivo editável · gravação local com backup.';
    paintCode();
}
function paintCode(){
    $('gutter').textContent=$('source').value.split('\n').map((_,i)=>i+1).join('\n');$('gutter').scrollTop=$('source').scrollTop;
}
async function saveCode(){
    if(!file||$('source').readOnly)return;
    await api(sourceRoute(file),$('source').value);sourceSaved=$('source').value;notify('Fonte salvo: '+file);
}

function renderPalette(){
    const q=$('filter').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    let group='';$('palette').replaceChildren();
    for(const [type,def] of Object.entries(lib.types)){
        if((def.profile||null)!==(project?.profile||null)&&!['text','meter'].includes(type))continue;
        const variants=type==='bc_load'?[
            ['board','Quadro elétrico BC'],['converter_dcac','Conversor CC/CA'],
            ['reserve_output','Saída de reserva'],['external_interface','Interface elétrica externa']
        ]:[['',def.name]];
        for(const [kind,titleText] of variants){
            const name=titleText.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
            if(!name.includes(q)&&!def.group.toLowerCase().includes(q))continue;
            if(group!==def.group){group=def.group;const title=document.createElement('div');title.className='groupTitle';title.textContent=group;$('palette').append(title);}
            const key=kind?type+':'+kind:type;
            const b=document.createElement('button');b.className='paletteItem';b.draggable=true;b.dataset.type=key;b.title=def.description;
            b.innerHTML=draw.symbol(type,kind)+'<span>'+draw.escape(titleText)+'</span>';
            b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',key);e.dataTransfer.effectAllowed='copy';});
            b.addEventListener('click',()=>{if(project){let x=view[0]+view[2]*.5,y=view[1]+view[3]*.5;while(project.objects.some(o=>Math.abs(o.x-x)<70&&Math.abs(o.y-y)<60)&&x<2250&&y<1450){x+=80;y+=60;}insert(key,x,y);}});
            $('palette').append(b);
        }
    }
}
function nextId(type){
    const prefix=lib.types[type].prefix;let i=1,id;
    do{id=prefix+'_'+String(i++).padStart(2,'0');}while(project.objects.some(o=>o.id===id));
    return id;
}
function insert(key,x,y){
    const [type,kind]=key.split(':');
    if(!Object.hasOwn(lib.types,type)||!project)return;
    if(project.objects.length>=80)return notify('Limite de 80 objetos.');
    const before=clone(project),id=nextId(type);
    const object=lib.make(type,id,clamp(snap(x),60,2340),clamp(snap(y),60,1540));
    if(type==='text')object.label='Texto';
    if(type==='bc_load'&&kind){object.visualKind=kind;if(kind==='reserve_output')object.rotation=270;}
    lib.assignBoardAt(project,object);
    project.objects.push(object);try{lib.validate(project);}catch(e){project=before;notify(e.message);return;}selected=[id];selectedWire=null;selectedBoard=null;changed(before);
}
function fitView(){
    if(!project)return;
    view=draw.bounds(project);
    // Uma folha mínima mantém o desenho utilizável ao criar projetos em branco.
    const w=Math.max(view[2],700),h=Math.max(view[3],420);
    view=[Math.max(0,view[0]-(w-view[2])/2),Math.max(0,view[1]-(h-view[3])/2),w,h];baseWidth=w;renderDesign();
}
function zoom(factor,cx=view[0]+view[2]/2,cy=view[1]+view[3]/2) {
    const scale=clamp(view[2]*factor,220,3300)/view[2];
    view=[cx+(view[0]-cx)*scale,cy+(view[1]-cy)*scale,view[2]*scale,view[3]*scale];renderDesign();
}
function svgPoint(e){
    const svg=$('design'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
}
function setTool(next){
    tool=next;armed=null;
    for(const [id,t] of [['selectTool','select'],['connectTool','connect'],['boardTool','board'],['panTool','pan']])$(id).classList.toggle('active',tool===t);
    $('design').classList.toggle('board-mode',tool==='board');
    $('design').classList.toggle('pan',tool==='pan');$('design').classList.toggle('connect',tool==='connect');
    renderDesign();
}
function renderDesign(){
    if(!project)return;
    const svg=$('design');svg.setAttribute('viewBox',view.join(' '));
    svg.innerHTML='<defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#31465a" stroke-width=".65"/></pattern></defs><rect x="-2400" y="-1600" width="7200" height="4800" fill="url(#grid)"/>'+draw.render(project,{}, {selected,wire:selectedWire,port:armed,selectedBoard});
    if(drag?.boardRect){
        const b=drag.boardRect;
        svg.insertAdjacentHTML('beforeend','<rect x="'+b.x+'" y="'+b.y+'" width="'+b.width+'" height="'+b.height+'" fill="#70baf2" fill-opacity=".10" stroke="#70baf2" stroke-width="2" stroke-dasharray="8 4" pointer-events="none"/>');
    }
    $('zoomLabel').textContent=Math.round(baseWidth/view[2]*100)+'%';
    $('counts').textContent=project.objects.length+' objetos · '+project.connections.length+' conexões · '+draw.boardRegions(project).length+' quadros';
    $('hint').textContent=armed?'Selecione uma porta compatível para concluir a ligação.':tool==='connect'?'Clique na primeira porta e depois na segunda.':tool==='board'?'Arraste para traçar o quadro; depois informe o nome.':tool==='pan'?'Arraste para deslocar. Use a roda do mouse para zoom.':'Arraste objetos · Ctrl para selecionar vários · clique em portas para ligar.';
    $('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;$('copy').disabled=!selected.length;$('paste').disabled=!clipboard;
    $('remove').disabled=!selected.length&&!selectedWire&&!selectedBoard;$('align').disabled=selected.length<2;
}
function connect(id,port){
    if(!armed){armed={id,port};renderDesign();return;}
    if(armed.id===id&&armed.port===port){armed=null;renderDesign();return;}
    let from=armed,to={id,port};
    const a=project.objects.find(o=>o.id===from.id),b=project.objects.find(o=>o.id===to.id);
    const pa=lib.types[a.type].ports[from.port],pb=lib.types[b.type].ports[to.port];
    if(pa.direction==='in'&&pb.direction==='out')[from,to]=[to,from];
    const before=clone(project),candidate=clone(project);let i=1;
    while(candidate.connections.some(c=>c.id==='C_'+i))i++;
    candidate.connections.push({id:'C_'+i,from,to});
    try{lib.validate(candidate);project=candidate;armed=null;changed(before);}
    catch(e){notify(e.message);armed=null;renderDesign();}
}
function remove(){
    if(!selected.length&&!selectedWire&&!selectedBoard)return;
    const before=clone(project);
    if(selectedBoard){lib.deleteBoard(project,selectedBoard);selectedBoard=null;changed(before);return;}
    project.connections=project.connections.filter(c=>c.id!==selectedWire&&!selected.includes(c.from.id)&&!selected.includes(c.to.id));
    project.objects=project.objects.filter(o=>!selected.includes(o.id));
    selected=[];selectedWire=null;armed=null;changed(before);
}
function copyObjects(){
    if(!selected.length)return;
    clipboard={objects:clone(project.objects.filter(o=>selected.includes(o.id))),connections:clone(project.connections.filter(c=>selected.includes(c.from.id)&&selected.includes(c.to.id)))};
    renderDesign();notify('Objetos copiados.');
}
function pasteObjects(){
    if(!project||!clipboard)return;
    if(project.objects.length+clipboard.objects.length>80)return notify('Limite de objetos atingido.');
    const before=clone(project),mapping={};selected=[];
    for(const original of clipboard.objects){
        const o=clone(original);o.id=nextId(o.type);mapping[original.id]=o.id;if(o.label===original.id)o.label=o.id;
        o.x=clamp(o.x+30,60,2340);o.y=clamp(o.y+30,60,1540);lib.assignBoardAt(project,o);project.objects.push(o);selected.push(o.id);
    }
    for(const c of clipboard.connections){let i=1;while(project.connections.some(v=>v.id==='C_'+i))i++;project.connections.push({id:'C_'+i,from:{id:mapping[c.from.id],port:c.from.port},to:{id:mapping[c.to.id],port:c.to.port}});}
    selectedWire=null;selectedBoard=null;try{lib.validate(project);changed(before);}catch(e){project=before;selected=[];renderDesign();notify(e.message);}
}
function undo(redo=false){
    const a=redo?redoStack:undoStack,b=redo?undoStack:redoStack;
    if(!a.length)return;b.push(clone(project));project=a.pop();selected=[];selectedWire=null;selectedBoard=null;armed=null;changed();
}
function renderInspector(){
    const panel=$('inspector');panel.replaceChildren();
    if(!project)return;
    if(selectedBoard){
        const b=draw.boardRegions(project).find(v=>v.name===selectedBoard);
        if(!b){selectedBoard=null;return renderInspector();}
        $('objectType').textContent='Quadro / setor';
        // Formulário permite renomear, alterar limites e apagar somente o quadro.
        panel.innerHTML='<form id="boardForm"><div class="field"><label for="boardName">Nome do quadro</label><input id="boardName" maxlength="60" required></div>'+
            [['boardX','Posição X',0,2400,b.left],['boardY','Posição Y',0,1600,b.top],['boardW','Largura',60,2400,b.right-b.left],['boardH','Altura',60,1600,b.bottom-b.top]].map(([id,label,min,max,value])=>
                '<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="any" required value="'+value+'"></div>').join('')+
            '<p class="description">'+project.objects.filter(o=>o.board===selectedBoard).length+' componentes associados. Ao aplicar novos limites, a associação é recalculada.</p>'+
            '<button type="submit" class="primary">APLICAR</button> <button type="button" class="danger" id="deleteBoard">EXCLUIR</button></form>';
        $('boardName').value=selectedBoard;
        $('deleteBoard').onclick=remove;
        $('boardForm').onsubmit=e=>{
            e.preventDefault();
            const before=clone(project),name=$('boardName').value.trim();
            try{
                lib.putBoard(project,{name,x:Number($('boardX').value),y:Number($('boardY').value),width:Number($('boardW').value),height:Number($('boardH').value)},selectedBoard);
                selectedBoard=name;changed(before);
            }catch(error){project=before;notify(error.message);renderInspector();renderDesign();}
        };
        return;
    }
    if(selectedWire){
        const c=project.connections.find(v=>v.id===selectedWire);
        $('objectType').textContent='Conexão selecionada';
        panel.innerHTML='<p class="description">'+draw.escape(c.from.id+'.'+c.from.port)+' → '+draw.escape(c.to.id+'.'+c.to.port)+'</p><button id="deleteWire" class="danger">EXCLUIR CONEXÃO</button>';
        $('deleteWire').onclick=remove;return;
    }
    if(selected.length!==1){
        $('objectType').textContent=selected.length?selected.length+' objetos selecionados':'Nenhum objeto selecionado';
        panel.innerHTML='<p class="description">'+(selected.length?'Use Alinhar, Copiar ou Excluir na barra de ferramentas.':'Selecione um componente para editar seus parâmetros e sua aparência.')+'</p>';
        const notes=lib.warnings(project);
        if(notes.length){
            const title=document.createElement('div');title.className='inspectorTitle';title.textContent='Portas sem conexão';panel.append(title);
            const p=document.createElement('p');p.className='description';p.textContent=notes.slice(0,12).join(' · ')+(notes.length>12?' …':'');panel.append(p);
        }
        return;
    }
    const o=project.objects.find(v=>v.id===selected[0]);if(!o)return;
    const def=lib.types[o.type];$('objectType').textContent=def.name+' · '+o.id;
    const addTitle=t=>{const d=document.createElement('div');d.className='inspectorTitle';d.textContent=t;panel.append(d);};
    const description=document.createElement('p');description.className='description';description.textContent=def.description;panel.append(description);
    function field(label,value,commit,options={}){
        const row=document.createElement('div');row.className='field';
        const l=document.createElement('label');l.textContent=label+(options.unit?' ('+options.unit+')':'');
        const input=document.createElement(options.choices?'select':'input');l.id='label-'+panel.querySelectorAll('.field').length;input.setAttribute('aria-labelledby',l.id);
        if(options.choices)optionList(input,options.choices);
        else { input.type=options.numeric?'number':'text';if(options.numeric){input.min=options.min;input.max=options.max;input.step=options.step??'any';}else input.maxLength=100; }
        input.value=value;row.append(l,input);panel.append(row);
        input.addEventListener('change',()=>{
            const before=clone(project);
            try{commit(options.numeric?Number(input.value):input.value);lib.validate(project);changed(before);}
            catch(e){project=before;notify(e.message);renderInspector();renderDesign();}
        });
    }
    addTitle('Interface');
    field('Rótulo',o.label,v=>o.label=v);
    if(o.type!=='text') field('Quadro / setor',o.board||'',v=>{
        if(v.trim())o.board=v.trim();else delete o.board;
    });
    if (o.type==='bc_load') field('Simbologia',o.visualKind||(/^DCAC[12]$/.test(o.id)?'converter_dcac':'board'),
        v=>o.visualKind=v,{choices:[['board','Quadro elétrico'],['converter_dcac','Conversor CC/CA'],['reserve_output','Saída de reserva'],['external_interface','Interface elétrica externa']]});
    field('Rotação',o.rotation,v=>o.rotation=Number(v),{choices:[[0,'0°'],[90,'90°'],[180,'180°'],[270,'270°']]});
    field('Escala',o.scale,v=>o.scale=v,{numeric:true,min:.5,max:2,step:.1});
    field('Posição X',o.x,v=>{o.x=v;lib.assignBoardAt(project,o);},{numeric:true,min:0,max:2400,step:10});
    field('Posição Y',o.y,v=>{o.y=v;lib.assignBoardAt(project,o);},{numeric:true,min:0,max:1600,step:10});
    if(Object.keys(def.params).length){
        addTitle('Modelo físico');
        for(const [key,param] of Object.entries(def.params))field(param.label,o.params[key],v=>o.params[key]=v,{numeric:true,...param});
    }
    if(Object.keys(def.ports).length){
        addTitle('Conectores');
        for(const p of Object.values(def.ports)){
            const row=document.createElement('div');row.className='portInfo';
            const dot=document.createElement('span');dot.className='dot';dot.style.background=lib.domains[p.domain].color;
            const label=document.createElement('span');label.textContent=p.label;row.append(dot,label);panel.append(row);
        }
    }
}
const design=$('design');
design.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';});
design.addEventListener('drop',e=>{e.preventDefault();const p=svgPoint(e);insert(e.dataTransfer.getData('text/plain'),p.x,p.y);});
design.addEventListener('wheel',e=>{e.preventDefault();const p=svgPoint(e);zoom(e.deltaY>0?1.12:.89,p.x,p.y);},{passive:false});
design.addEventListener('pointerdown',e=>{
    if(!project)return;
    if(e.button===1||e.altKey||tool==='pan'){
        e.preventDefault();drag={pan:true,clientX:e.clientX,clientY:e.clientY,view:[...view],factor:1/design.getScreenCTM().a};design.setPointerCapture(e.pointerId);return;
    }
    if(e.button!==0)return;
    if(tool==='board'){
        e.preventDefault();
        const p=svgPoint(e),start={x:clamp(snap(p.x),0,2400),y:clamp(snap(p.y),0,1600)};
        drag={boardRect:{x:start.x,y:start.y,width:0,height:0},start};
        selected=[];selectedWire=null;selectedBoard=null;armed=null;
        design.setPointerCapture(e.pointerId);renderDesign();renderInspector();return;
    }
    const obj=e.target.closest('[data-object]'),port=e.target.closest('[data-port]'),wire=e.target.closest('[data-wire]'),board=e.target.closest('[data-board]');
    if(port&&obj){connect(obj.dataset.object,port.dataset.port);return;}
    if(tool==='connect'){armed=null;renderDesign();return;}
    if(board&&!obj&&!wire){selected=[];selectedWire=null;selectedBoard=board.dataset.board;armed=null;renderDesign();renderInspector();return;}
    if(wire){selected=[];selectedBoard=null;selectedWire=wire.dataset.wire;renderDesign();renderInspector();return;}
    if(obj){
        const id=obj.dataset.object;selectedWire=null;selectedBoard=null;armed=null;
        if(e.ctrlKey||e.shiftKey||e.metaKey){selected=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id];renderDesign();renderInspector();return;}
        if(!selected.includes(id))selected=[id];
        const p=svgPoint(e);drag={start:p,before:clone(project),positions:project.objects.filter(o=>selected.includes(o.id)).map(o=>({id:o.id,x:o.x,y:o.y})),moved:false};
        design.setPointerCapture(e.pointerId);renderDesign();renderInspector();
    }else{selected=[];selectedWire=null;selectedBoard=null;armed=null;renderDesign();renderInspector();}
});
design.addEventListener('pointermove',e=>{
    if(!drag)return;
    if(drag.pan){view=[drag.view[0]-(e.clientX-drag.clientX)*drag.factor,drag.view[1]-(e.clientY-drag.clientY)*drag.factor,drag.view[2],drag.view[3]];renderDesign();return;}
    if(drag.boardRect){
        const p=svgPoint(e),x=clamp(snap(p.x),0,2400),y=clamp(snap(p.y),0,1600);
        drag.boardRect={x:Math.min(x,drag.start.x),y:Math.min(y,drag.start.y),width:Math.abs(x-drag.start.x),height:Math.abs(y-drag.start.y)};
        renderDesign();return;
    }
    const p=svgPoint(e),dx=snap(p.x-drag.start.x),dy=snap(p.y-drag.start.y);
    if(dx||dy)drag.moved=true;
    for(const pos of drag.positions){const o=project.objects.find(v=>v.id===pos.id);o.x=clamp(pos.x+dx,40,2360);o.y=clamp(pos.y+dy,40,1560);}renderDesign();
});
function finishDrag(e){
    if(!drag)return;
    const d=drag;drag=null;
    if(d.boardRect){
        const rect=d.boardRect;renderDesign();
        if(e?.type==='pointercancel'||rect.width<60||rect.height<60)return;
        pendingBoardRect=rect;confirmRedraw='';
        $('drawBoardName').value='';$('drawBoardMessage').textContent='';$('drawBoardApply').textContent='CRIAR';
        $('drawBoardDialog').showModal();
        return;
    }
    if(d.moved){
        for(const o of project.objects.filter(o=>selected.includes(o.id)))lib.assignBoardAt(project,o);
        changed(d.before);
    }else renderDesign();
}
// Diálogo interno funciona também quando o editor está incorporado no portal.
$('drawBoardCancel').onclick=()=>$('drawBoardDialog').close();
$('drawBoardDialog').addEventListener('close',()=>{pendingBoardRect=null;confirmRedraw='';});
$('drawBoardName').oninput=()=>{confirmRedraw='';$('drawBoardApply').textContent='CRIAR';$('drawBoardMessage').textContent='';};
$('drawBoardForm').onsubmit=e=>{
    e.preventDefault();
    if(!pendingBoardRect)return;
    const label=$('drawBoardName').value.trim();
    if(!label){$('drawBoardMessage').textContent='Informe um nome.';return;}
    const exists=draw.boardRegions(project).some(b=>b.name===label);
    if(exists&&confirmRedraw!==label){
        confirmRedraw=label;$('drawBoardMessage').textContent='Já existe um quadro com esse nome. Confirme para redefinir seus limites.';
        $('drawBoardApply').textContent='REDESENHAR';return;
    }
    const before=clone(project);
    try{
        lib.putBoard(project,{...pendingBoardRect,name:label});
        $('drawBoardDialog').close();
        selectedBoard=label;setTool('select');changed(before);
    }catch(error){project=before;$('drawBoardMessage').textContent=error.message;}
};
design.addEventListener('pointerup',finishDrag);design.addEventListener('pointercancel',finishDrag);
function splitter(id,variable,left){
    const el=$(id);
    el.addEventListener('pointerdown',e=>{
        const start=e.clientX,side=left?$('library'):$('properties'),width=side.offsetWidth;
        el.setPointerCapture(e.pointerId);
        const move=ev=>document.documentElement.style.setProperty(variable,clamp(width+(ev.clientX-start)*(left?1:-1),110,Math.min(520,innerWidth*.48))+'px');
        const up=()=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);};
        el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
    });
}
splitter('splitLeft','--left',true);splitter('splitRight','--right',false);

function stopTest(){testMenu.close();running=false;testAutoStart=false;clearInterval(testTimer);testTimer=null;testAnimator?.clear();testAnimator=null;}
function initTest(){
    stopTest();model=CBTEngine.createModel(project);elapsed=0;history=[];previewState=model.state();
    running=true;testAnimator=draw.createRotorAnimator($('preview'));
    $('telemetry').replaceChildren(); $('telemetry').dataset.project='';
    const signals=lib.catalog(project).filter(s=>s.name!=='time_s');
    optionList($('trendSignal'),signals.map(s=>[s.name,s.description+' '+s.unit]));
    configureOscilloscopes(signals);
    testViewport.reset(draw.bounds(project));
    const warnings=model.diagnostics();
    $('testMessage').textContent=warnings.length?warnings.join(' · '):'Prévia local · modelo padrão. custom.js executa apenas no simulador Node publicado.';
    refreshTest();
    testTimer=setInterval(()=>{
        if(!running)return;
        try{const delta=.1*(model.defaultSpeed||1);model.step(delta);elapsed+=delta;previewState=model.state();history.push({t:elapsed,...previewState});if(history.length>500)history.shift();refreshTest();}
        catch(e){running=false;notify(e.message);}
    },100);
}
function refreshTest(){
    draw.updateOperational($('preview'),project,previewState);
    testMenu.update();
    testAnimator?.sync({...previewState,time_s:elapsed,running});
    $('clock').textContent=(running?'EXECUTANDO':'PAUSADO')+' · '+elapsed.toFixed(1)+' s';
    $('run').disabled=running;$('pause').disabled=!running;
    // Os sinais são leituras; as manobras são feitas no menu do equipamento.
    const catalog=lib.catalog(project).filter(s=>s.name!=='time_s'),panel=$('telemetry');
    if(panel.dataset.project!==projectName||panel.children.length!==catalog.length){
        panel.replaceChildren();panel.dataset.project=projectName;
        for(const s of catalog){
            const row=document.createElement('div');row.className='signal';row.dataset.signal=s.name;
            const label=document.createElement('span');label.className='name';label.textContent=s.description;
            const value=document.createElement('span');value.className='reading';value.dataset.value=s.name;
            row.append(label,value);panel.append(row);
        }
    }
    for(const [i,s] of catalog.entries()){
        const value=previewState[s.name];panel.children[i].lastElementChild.textContent=draw.num(value)+(s.unit?' '+s.unit:'');
    }
    plot();
}
function operateSignal(key,value){
    if(!model)return;
    try {
        model.set(key,value);
        if(testAutoStart){running=true;testAutoStart=false;}
        previewState=model.state();
        refreshTest();
    } catch(e){notify(e.message);}
}
let extraOscilloscopes=new Set();
function configureOscilloscopes(signals){
    const valid=new Set(signals.map(s=>s.name));
    extraOscilloscopes=new Set([...extraOscilloscopes].filter(n=>valid.has(n)));
    const list=$('extraSignals');list.replaceChildren();
    for(const s of signals){
        const row=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=extraOscilloscopes.has(s.name);
        c.onchange=()=>{if(c.checked&&extraOscilloscopes.size>=8){c.checked=false;notify('Até oito gráficos adicionais.');return;}c.checked?extraOscilloscopes.add(s.name):extraOscilloscopes.delete(s.name);buildExtraCharts();plot();};
        row.append(c,document.createTextNode(' '+s.description+' '+s.unit));list.append(row);
    }
    buildExtraCharts();
}
function buildExtraCharts(){
    const area=$('extraCharts');area.replaceChildren();
    for(const key of extraOscilloscopes){
        const chart=document.createElement('div');chart.className='trend extraTrend';
        const canvas=document.createElement('canvas');canvas.dataset.signal=key;canvas.setAttribute('aria-label',key);
        const label=document.createElement('span');label.className='extraValue';chart.append(canvas,label);area.append(chart);
    }
}
function plot(){
    plotOne($('trend'),$('trendSignal').value,$('trendValue'));
    for(const c of $('extraCharts').querySelectorAll('canvas'))plotOne(c,c.dataset.signal,c.nextElementSibling);
}
function plotOne(c,key,reading){
    const r=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
    if(r.width<1||r.height<1)return;
    const w=r.width,h=r.height;c.width=w*dpr;c.height=h*dpr;
    const ctx=c.getContext('2d');ctx.scale(dpr,dpr);
    const data=history.map(x=>({t:x.t,v:x[key]})).filter(x=>Number.isFinite(x.v));
    const vals=data.map(x=>x.v),min=Math.min(0,...vals),max=Math.max(min+1,...vals),x0=data[0]?.t||0,x1=Math.max(x0+1,data.at(-1)?.t||1);
    const pad={l:50,r:20,t:14,b:25};
    ctx.font='10px Arial';ctx.fillStyle='#8faabd';ctx.strokeStyle='#2c4356';ctx.lineWidth=1;
    for(let i=0;i<=4;i++){
        const y=pad.t+i*(h-pad.t-pad.b)/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillText(draw.num(max-i*(max-min)/4),4,y+3);
        const x=pad.l+i*(w-pad.l-pad.r)/4;ctx.fillText((x0+i*(x1-x0)/4).toFixed(1)+'s',x-10,h-7);
    }
    if(data.length){ctx.beginPath();ctx.strokeStyle='#73c3f5';ctx.lineWidth=2;data.forEach((p,i)=>{
        const x=pad.l+(p.t-x0)/(x1-x0)*(w-pad.l-pad.r),y=pad.t+(max-p.v)/(max-min)*(h-pad.t-pad.b);
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
    });ctx.stroke();}
    reading.textContent=key?key+' = '+draw.num(previewState[key]):'Nenhum sinal';
}

async function publish(){
    await flush();const port=Number($('port').value);
    if(!Number.isInteger(port)||port<1024||port>65535||[8080,8100,8200,8400,8760,8770,8781].includes(port))throw Error('Porta inválida ou reservada');
    if(project){
        if(!project.objects.length)throw Error('Adicione os componentes antes de publicar.');
        const warnings=CBTEngine.createModel(project).diagnostics();
        if(warnings.length&&!confirm('O projeto possui pendências:\n'+warnings.slice(0,8).join('\n')+'\nPublicar mesmo assim?'))return;
    }
    $('publishButton').disabled=true;$('downloadArea').hidden=true;$('result').textContent='Validando e gerando o ZIP…';
    try{
        // Preserva a descoberta de sinais por comentários para projetos JS legados.
        if(!installed&&!project){
            const source=await api('/model/'+projectName),old=JSON.parse(await api('/metadata/'+projectName));
            const read=new Set(['time_s',...old.filter(x=>['R','RW'].includes(x.access)).map(x=>x.name)]),write=new Set(old.filter(x=>['W','RW'].includes(x.access)).map(x=>x.name));
            for(const m of source.matchAll(/\/\/\s*CBT_(READ|WRITE):\s*([A-Za-z_]\w*)/g))(m[1]==='READ'?read:write).add(m[2]);
            await api('/metadata/'+projectName,[...new Set([...read,...write])].map(name=>({...{type:'number',unit:'',description:''},...old.find(x=>x.name===name),name,access:read.has(name)?write.has(name)?'RW':'R':'W'})));
        }
        $('result').textContent=await api((installed?'/publishinstalled/':'/publish/')+projectName,String(port));
        $('downloadZip').href=CBTWebAPI.download; $('downloadZip').download=projectName+'_web.zip';$('downloadArea').hidden=false;
    }catch(e){$('result').textContent=e.message;throw e;}finally{$('publishButton').disabled=false;}
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>guarded(()=>showTab(b.dataset.tab));
$('projects').onchange=()=>{const value=$('projects').value,old=installed?projectName:'project:'+projectName;guarded(async()=>{try{await openProject(value);}catch(e){$('projects').value=old;throw e;}});};
$('new').onclick=()=>{$('projectName').value='';$('newError').textContent='';$('newDialog').showModal();};
$('cancelNew').onclick=()=>$('newDialog').close();
$('newForm').onsubmit=e=>{e.preventDefault();guarded(async()=>{
    try{
        await flush();
        const name=$('projectName').value.trim();await api('/newvisual/'+name,{kind:$('template').value});
        $('newDialog').close();await listProjects();await openProject('project:'+name);notify('Projeto criado: '+name);
    }catch(e){$('newError').textContent=e.message;if(!$('newDialog').open)notify(e.message);}
});};
$('newDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
document.querySelector('[data-open-code]').onclick=()=>guarded(()=>showTab('code'));
document.querySelector('[data-open-publish]').onclick=()=>guarded(()=>showTab('publish'));
document.querySelector('[data-new-project]').onclick=()=>$('new').click();
$('saveProject').onclick=()=>guarded(async()=>{await saveVisual();notify('Projeto salvo. Fontes JavaScript atualizados.');});
$('selectTool').onclick=()=>setTool('select');$('connectTool').onclick=()=>setTool('connect');$('panTool').onclick=()=>setTool('pan');$('boardTool').onclick=()=>setTool('board');
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);$('copy').onclick=copyObjects;$('paste').onclick=pasteObjects;$('remove').onclick=remove;
$('align').onchange=()=>{const axis=$('align').value;$('align').value='';if(!axis||selected.length<2)return;const before=clone(project),ref=project.objects.find(o=>o.id===selected[0]);for(const o of project.objects.filter(o=>selected.includes(o.id)))o[axis]=ref[axis];changed(before);};
$('zoomIn').onclick=()=>zoom(.8);$('zoomOut').onclick=()=>zoom(1.25);$('fit').onclick=fitView;
$('toggleLibrary').onclick=()=>document.body.classList.toggle('no-library');$('toggleProps').onclick=()=>document.body.classList.toggle('no-props');
$('filter').oninput=renderPalette;
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){notify(e.message);}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').title=document.fullscreenElement?'Sair da tela cheia':'Tela cheia';});
$('fileChoice').onchange=()=>guarded(async()=>{const next=$('fileChoice').value;try{await flush();await readCode(next);}catch(e){$('fileChoice').value=file;throw e;}});
$('saveCode').onclick=()=>guarded(saveCode);$('source').oninput=paintCode;$('source').onscroll=paintCode;
$('source').onkeydown=e=>{if(e.key==='Tab'&&!$('source').readOnly){e.preventDefault();const t=$('source');t.setRangeText('    ',t.selectionStart,t.selectionEnd,'end');paintCode();}};
$('importCode').onclick=()=>{$('sourceFile').accept='.'+file.split('.').pop();$('sourceFile').click();};
$('sourceFile').onchange=()=>guarded(async()=>{const f=$('sourceFile').files[0];if(f&&confirm('Substituir o conteúdo em edição pelo arquivo selecionado?')){$('source').value=await f.text();paintCode();}$('sourceFile').value='';});
$('run').onclick=()=>{running=true;testAutoStart=false;refreshTest();};$('pause').onclick=()=>{running=false;testAutoStart=false;refreshTest();};
$('reset').onclick=()=>{testMenu.close();running=false;testAutoStart=true;model.reset();elapsed=0;history=[];previewState=model.state();testAnimator?.clear();refreshTest();};
const testMenu = CBTObjectMenu.attach($('preview'),{
    getProject:()=>project,
    getState:()=>testTimer ? previewState : null,
    send:operateSignal
});
const testViewport = CBTViewport.attach($('preview'),{
    minus:$('testZoomOut'),plus:$('testZoomIn'),level:$('testZoomLevel'),fit:$('testFit')
});
$('trendSignal').onchange=plot;window.addEventListener('resize',()=>{if(tab==='test')plot();});
$('publishButton').onclick=()=>guarded(publish);
document.addEventListener('keydown',e=>{
    if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();guarded(()=>tab==='code'?saveCode():saveVisual());return;}
    if(!project||tab!=='visual'||e.target.closest('input,textarea,select,dialog'))return;
    if(e.key==='Escape'){armed=null;setTool('select');}
    if(e.key==='Delete'){e.preventDefault();remove();}
    if(e.ctrlKey){const k=e.key.toLowerCase(),fn={z:()=>undo(e.shiftKey),y:()=>undo(true),c:copyObjects,v:pasteObjects}[k];if(fn){e.preventDefault();fn();}}
});
window.addEventListener('beforeunload',e=>{
    // O rascunho visual também fica em armazenamento local, para a navegação
    // entre os módulos do portal que destrói e recria este iframe.
    if(dirty||(tab==='code'&&file&&$('source').value!==sourceSaved)){e.preventDefault();e.returnValue='';}
});
renderPalette();
guarded(async()=>{
    await listProjects();
    const last=[...$('projects').options].find(o=>o.value==='project:SIM_03_Circuito')||$('projects').options[0];
    await openProject(last.value);
});

// Importação/exportação no formato nativo cbt.visual/1, independente do cadastro.
$('exportJSON').onclick=()=>guarded(async()=>{
    if(!project)throw Error('Selecione um projeto visual.');
    await flush();const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=projectName+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
});
$('importJSON').onclick=()=>$('jsonFile').click();
$('jsonFile').onchange=()=>{
    const f=$('jsonFile').files[0];$('jsonFile').value='';if(!f)return;
    guarded(async()=>{
        await flush();
        const data=JSON.parse(await f.text());lib.validate(data);
        const proposed=(data.name+'_copia').slice(0,40);
        const name=prompt('Nome do novo projeto (não substitui o original):',proposed);
        if(!name)return;
        if(!/^[A-Za-z0-9_]{1,40}$/.test(name))throw Error('Nome inválido');
        await api('/importvisual/'+name,data);await listProjects();await openProject('project:'+name);notify('JSON importado; JavaScript gerado.');
    });
};
// Redimensionamento vertical para manter modelo e curvas na mesma janela.
(()=>{
    const bar=$('trendSplit'),area=$('trendArea'),bench=$('testBench');
    const resize=h=>{area.style.height=clamp(h,90,Math.max(90,bench.clientHeight-160))+'px';if(model)plot();};
    bar.addEventListener('pointerdown',e=>{
        bar.setPointerCapture(e.pointerId);const y=e.clientY,h=area.offsetHeight;
        const move=ev=>resize(h+y-ev.clientY);
        const end=()=>{bar.removeEventListener('pointermove',move);bar.removeEventListener('pointerup',end);bar.removeEventListener('pointercancel',end);};
        bar.addEventListener('pointermove',move);bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
    });
    bar.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();resize(area.offsetHeight+(e.key==='ArrowUp'?20:-20));}});
})();
