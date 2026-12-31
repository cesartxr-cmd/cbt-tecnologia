/* API local em memória/persistência; mantém os contratos do editor congelado. */
const CBTWebAPI=(()=>{
 const key='cbt.simulation.web.projects.v1';
 let projects=structuredClone(CBTInitialProjects), download='';
 try {const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved)Object.assign(projects,saved);}catch{}
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(projects));}catch(e){throw Error('Armazenamento indisponível ou cheio. Exporte o JSON para preservar as alterações.');}};
 const protectedNames=new Set(['projeto.json','model.js','library.js','engine.js','profiles.js','draw.js','ihm.js','index.html','style.css','signals.json']);
 const valid=n=>/^[A-Za-z0-9_]{1,40}$/.test(n);
 const encode=s=>new TextEncoder().encode(s);
 // ZIP sem compressão, padrão PKZIP; não depende de CDN ou servidor.
 function zip(files){
  let parts=[],central=[],offset=0,size=0;
  const crc=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1));}return (c^0xffffffff)>>>0;};
  const header=(n,fill)=>{let b=new Uint8Array(n);fill(new DataView(b.buffer));return b;};
  for(const [n,v] of Object.entries(files)){const name=encode(n),data=encode(v),c=crc(data);
   const l=header(30,d=>{d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,2048,true);d.setUint32(14,c,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,name.length,true);});
   const h=header(46,d=>{d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,2048,true);d.setUint32(16,c,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);});
   parts.push(l,name,data);central.push(h,name);offset+=l.length+name.length+data.length;size+=h.length+name.length;
  }
  const end=header(22,d=>{d.setUint32(0,0x06054b50,true);d.setUint16(8,central.length/2,true);d.setUint16(10,central.length/2,true);d.setUint32(12,size,true);d.setUint32(16,offset,true);});
  return new Blob([...parts,...central,end],{type:'application/zip'});
 }
 function generate(p,project){CBTLibrary.validate(project);Object.assign(p,CBTGenerate(project));p['runtime.js']=CBTVisualSources[project.profile?'profile-runtime.js':'runtime.js'];p['custom.js']??='module.exports=null;';return {files:Object.keys(p),warnings:CBTEngine.createModel(project).diagnostics()};}
 function publish(p,name,port){
  const project=JSON.parse(p['projeto.json']);const mf=JSON.parse(p['framework.json']||'{}');mf.name=name;mf.port=port;
  const mods=['library','profiles','engine','model','custom','runtime'].map(k=>JSON.stringify(k)+':function(module,exports,require){\n'+p[k+'.js']+'\n}').join(',\n');
  const bundle="(function(){const mods={"+mods+"};const cache={};function req(id){id=id.replace(/^\\.\\//,'').replace(/\\.js$/,'');if(!mods[id])throw Error('Módulo '+id);if(!cache[id]){const m=cache[id]={exports:{}};mods[id](m,m.exports,req);}return cache[id].exports;}window.CBTRuntime=req('runtime')(req('model')());window.CBTIdentity="+JSON.stringify(name)+";window.CBTSignals="+p['signals.json']+";})();";
  const files={'index.html':p['index.html'].replace('</head>','<script src="browser-model.js"></script><script src="sim-adapter.js"></script></head>'),'browser-model.js':bundle,'sim-adapter.js':CBTAdapterSource,'framework.json':JSON.stringify(mf,null,2)};
  for(const n of ['ihm.js','style.css','projeto.json','signals.json','model.js','runtime.js','engine.js','profiles.js','library.js','draw.js','custom.js'])if(p[n])files[n]=p[n];
  if(download)URL.revokeObjectURL(download);download=URL.createObjectURL(zip(files));return 'ZIP Web gerado. Extraia e abra index.html. Sem Node.js; comunicação virtual.';
 }
 async function request(path,body){
  const [route,name,...rest]=path.split('/').slice(1).map(decodeURIComponent), p=projects[name], file=rest.join('/');
  if(route==='projects')return Object.keys(projects).filter(x=>!/^SIM_0[12]$/.test(x)).sort().join('\n');
  if(['newvisual','importvisual'].includes(route)){
   if(!valid(name)||Object.keys(projects).some(x=>x.toLowerCase()===name.toLowerCase()))throw Error('Nome inválido ou já existente.');
   const project=route==='newvisual'?example(name,body.kind):{...body,name};const next=structuredClone(CBTTemplate);
   const mf=JSON.parse(next['framework.json']);mf.name=name;next['framework.json']=JSON.stringify(mf,null,2);
   const result=generate(next,project);projects[name]=next;persist();return JSON.stringify(result);
  }
  if(!p)throw Error('Projeto inexistente');
  if(['sources','projectfiles'].includes(route))return JSON.stringify(Object.keys(p).sort());
  if(['visual','visualinstalled'].includes(route)){if(body===undefined)return p['projeto.json'];const result=generate(p,body);persist();return JSON.stringify(result);}
  if(['source','projectfile'].includes(route)){if(!Object.hasOwn(p,file))throw Error('Arquivo inexistente');if(body===undefined)return p[file];if(protectedNames.has(file))throw Error('Arquivo gerado. Edite pelo projeto visual.');p[file]=String(body);persist();return 'Salvo';}
  if(route==='metadata')return p['signals.json']||'[]';
  if(route==='model')return p['model.js'];
  if(['publish','publishinstalled'].includes(route))return publish(p,name,Number(body));
  throw Error('Rota não implementada: '+route);
 }
 return {request,get download(){return download;},getProject(name){const p=projects[name];return p?.['projeto.json']?JSON.parse(p['projeto.json']):null;}};
})();
