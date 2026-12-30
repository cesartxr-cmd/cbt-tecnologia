/* CBT Media Studio V1.2 — montagem não destrutiva sobre masters de FPS constante. */
'use strict';
const $=id=>document.getElementById(id),video=$('preview'),sampleVideo=$('restoredPreview'),audio=$('musicPreview');
const media=new Map(),owned=new Set();
const live=$('livePreview'),sampleOrig=$('sampleOriginal');
let compare=false,offset=0,aiOK=false,aiExportId=null;
let clips=[],selected=-1,playhead=0,history=[],future=[],clipboard=null,music=null,previewId=null,exportId=null,serverOK=false,busy=false,aborter=null,playing=false,switching=false,seekToken=0,currentAsset=null,dragIndex=-1;
const fps=()=>+$('projectFPS').value,frames=c=>c.end-c.start,total=()=>clips.reduce((n,c)=>n+frames(c),0),firstFrame=i=>clips.slice(0,i).reduce((n,c)=>n+frames(c),0);
const status=msg=>{$('status').textContent=msg;};
function stamp(t){t=Math.max(0,t||0);const ms=Math.round(t*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');}
function point(g){if(!clips.length)return null;g=Math.max(0,Math.min(total()-1,Math.round(g)));let acc=0;for(let i=0;i<clips.length;i++){const c=clips[i],n=frames(c);if(g<acc+n)return {i,c,local:c.start+g-acc,g,origin:acc};acc+=n;}return null;}
const clipID=()=>globalThis.crypto?.randomUUID?.()||'clip-'+Date.now()+'-'+Math.random();
function newClip(asset){return {id:clipID(),asset:asset.id,start:0,end:asset.frames};}
function remember(){history.push({clips:structuredClone(clips),selected,playhead});if(history.length>100)history.shift();future=[];}
function mutate(fn){if(busy)return;pause();remember();fn();selected=Math.min(Math.max(selected,0),clips.length-1);playhead=clips.length?firstFrame(selected):0;draw();if(clips.length)void gotoFrame(playhead);else emptyPreview();}
function undo(redo=false){const from=redo?future:history,to=redo?history:future;if(!from.length||busy)return;pause();to.push({clips:structuredClone(clips),selected,playhead});const prev=from.pop();clips=prev.clips;selected=prev.selected;playhead=prev.playhead;draw();if(clips.length)void gotoFrame(playhead);else emptyPreview();}
function controls(){
  for(const id of ['aiSample','aiFull'])$(id).disabled=busy||!clips.length||!aiOK;
  const has=clips.length>0,selectedOK=has&&selected>=0;
  for(const id of ['addVideo','addBin','addMusic','newProject'])$(id).disabled=busy||!serverOK;
  for(const id of ['playTimeline','prevFrame','nextFrame','timelineSeek','splitClip','makeSample','exportVideo'])$(id).disabled=busy||!has||(['makeSample','exportVideo'].includes(id)&&!CBTMediaWeb.mime());
  for(const id of ['cutClip','copyClip','deleteClip','clipStart','clipEnd','applyTrim'])$(id).disabled=busy||!selectedOK;
  $('moveLeft').disabled=busy||selected<1;$('moveRight').disabled=busy||selected<0||selected>=clips.length-1;
  $('pasteClip').disabled=busy||!clipboard||!media.has(clipboard.asset);
  $('undoTimeline').disabled=busy||!history.length;$('redoTimeline').disabled=busy||!future.length;
  $('removeMusic').disabled=busy||!music;$('projectFPS').disabled=busy||media.size>0;
  $('cancelJob').hidden=!busy;$('busyBadge').hidden=!busy;
  $('addVideo').title=serverOK?'Importar arquivo de vídeo':'Carregamento indisponível';
}
function setBusy(on){busy=on;controls();if(!on)aborter=null;}
function drawBin(){
  const bin=$('mediaBin');bin.replaceChildren();
  if(!media.size){const p=document.createElement('p');p.className='muted';p.textContent='Adicione vídeos para começar.';bin.append(p);}
  for(const a of media.values()){
    const d=document.createElement('div');d.className='media-item';const strong=document.createElement('strong');strong.textContent=a.name;
    const small=document.createElement('small');small.textContent=a.width+' × '+a.height+' · '+stamp(a.frames/a.fps);
    const b=document.createElement('button');b.textContent='＋ Inserir na linha do tempo';b.disabled=busy;
    b.onclick=()=>mutate(()=>{clips.splice(selected>=0?selected+1:clips.length,0,newClip(a));selected=selected>=0?selected+1:clips.length-1;});
    d.append(strong,small,b);bin.append(d);
  }
}
function drawTimeline(){
  const t=$('timeline');t.replaceChildren();
  if(!clips.length){const p=document.createElement('span');p.className='timeline-empty';p.textContent='A linha do tempo está vazia.';t.append(p);}
  clips.forEach((c,i)=>{
    const d=document.createElement('button');d.className='clip'+(i===selected?' selected':'');d.draggable=!busy;d.disabled=busy;d.style.width=Math.max(120,Math.min(250,120+frames(c)/fps()*2))+'px';
    d.title='Cena '+(i+1)+' · '+stamp(c.start/fps())+' — '+stamp(c.end/fps());
    const label=document.createElement('strong');label.textContent=(i+1)+'. '+(media.get(c.asset)?.name||'Vídeo');
    const times=document.createElement('small');times.textContent=stamp(frames(c)/fps())+' · '+frames(c)+' quadros';
    d.append(label,times);d.onclick=()=>{pause();void gotoFrame(firstFrame(i));};
    d.ondragstart=e=>{dragIndex=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';};
    d.ondragover=e=>{if(dragIndex>=0){e.preventDefault();d.classList.add('dragover');}};
    d.ondragleave=()=>d.classList.remove('dragover');
    d.ondragend=()=>{dragIndex=-1;d.classList.remove('dragover');};
    d.ondrop=e=>{e.preventDefault();d.classList.remove('dragover');const from=dragIndex;dragIndex=-1;if(!busy&&from>=0&&from!==i&&from<clips.length)mutate(()=>{const [c]=clips.splice(from,1);clips.splice(i,0,c);selected=i;});};
    t.append(d);
  });
  $('timelineTotal').textContent=clips.length+' cenas · '+stamp(total()/fps());
  const c=clips[selected];$('clipStart').value=c?.start??'';$('clipEnd').value=c?.end??'';
  if(c){$('clipStart').max=media.get(c.asset).frames-1;$('clipEnd').max=media.get(c.asset).frames;}
  $('timelineSeek').max=Math.max(0,total()-1);
}
function drawPosition(){const p=point(playhead);$('timelineSeek').value=playhead;$('clock').textContent=stamp(playhead/fps())+' / '+stamp(total()/fps());$('frameInfo').textContent=p?'Quadro '+(playhead+1)+'/'+total()+' · Fonte '+(p.local+1):'Quadro —';}
function draw(){drawBin();drawTimeline();drawPosition();$('musicName').textContent=music?.name||'Nenhuma música';$('audioTrack').textContent=music?.name||'Sem faixa';controls();}
function emptyPreview(){pause();showSource();$('livePreview').hidden=true;seekToken++;currentAsset=null;video.removeAttribute('src');video.load();video.hidden=true;$('placeholder').hidden=false;sampleVideo.hidden=true;sampleOrig.hidden=live.hidden=true;$('sourceView').hidden=true;$('previewLabel').textContent='Prévia da edição';drawPosition();}
function pause(){playing=false;video.pause();live.pause();sampleOrig.pause();sampleVideo.pause();audio.pause();$('playTimeline').textContent='▶';}
function restoreMode(){return location.hash==='#restauracao';}
function syncLive(){
  if(compare||!restoreMode()||!clips.length||!video.getAttribute('src')){live.pause();return;}
  if(live.getAttribute('src')!==video.getAttribute('src')){live.src=video.src;live.load();}
  if(live.readyState>=1&&Math.abs(live.currentTime-video.currentTime)>(playing?.08:.001))try{live.currentTime=video.currentTime;}catch{}
  if(playing&&live.paused)live.play().catch(()=>{});else if(!playing&&!live.paused)live.pause();
}
function showSource(){
  compare=false;sampleVideo.pause();sampleOrig.pause();sampleVideo.hidden=sampleOrig.hidden=true;
  video.hidden=!clips.length;live.hidden=!clips.length||!restoreMode();
  $('placeholder').hidden=!!clips.length;$('resultHint').hidden=!!clips.length;
  $('sampleTransport').hidden=true;document.querySelector('.transport-row').hidden=false;
  $('sourceView').hidden=false;$('previewLabel').textContent=restoreMode()?'Comparação sincronizada':'Prévia da edição';
  $('resultTitle').textContent='RESTAURADO · PRÉVIA DE COR';syncLive();
}
function showComparison(a,p,title){
  compare=true;offset=p.local/fps();video.pause();video.hidden=true;live.pause();live.hidden=true;
  sampleOrig.src=media.get(p.c.asset).url;sampleOrig.load();sampleOrig.hidden=false;
  sampleVideo.src=a.url;sampleVideo.load();sampleVideo.hidden=false;
  $('placeholder').hidden=$('resultHint').hidden=true;$('sampleTransport').hidden=false;
  document.querySelector('.transport-row').hidden=true;
  $('resultTitle').textContent=title;$('previewLabel').textContent='Amostra pronta · original e restaurado';
  $('compareSeek').max=a.duration;$('compareSeek').value=0;$('comparePlay').textContent='▶';
  sampleOrig.onloadedmetadata=()=>{sampleOrig.currentTime=offset;};
}
function syncCompare(){
  if(!compare)return;
  const t=sampleVideo.currentTime;
  if(sampleOrig.readyState>=1&&Math.abs(sampleOrig.currentTime-offset-t)>(sampleVideo.paused?.025:.1))try{sampleOrig.currentTime=offset+t;}catch{}
  if(!sampleVideo.paused&&!sampleVideo.ended&&sampleOrig.paused)sampleOrig.play().catch(()=>{});
  if(sampleVideo.paused||sampleVideo.ended)sampleOrig.pause();
  $('compareSeek').value=t;$('compareTime').textContent=stamp(t);$('comparePlay').textContent=sampleVideo.paused?'▶':'Ⅱ';
}
$('comparePlay').onclick=()=>{if(sampleVideo.paused){if(sampleVideo.ended)sampleVideo.currentTime=0;sampleVideo.play().catch(e=>status(e.message));}else sampleVideo.pause();};
$('compareSeek').oninput=()=>{sampleVideo.currentTime=+$('compareSeek').value;syncCompare();};
function waitEvent(el,event,check,token,limit=15000){
  if(check())return Promise.resolve();
  return new Promise((resolve,reject)=>{
    let timer,poll;
    function finish(err){clearTimeout(timer);clearInterval(poll);el.removeEventListener(event,done);el.removeEventListener('canplay',done);el.removeEventListener('error',error);err?reject(err):resolve();}
    function done(){if(token!==seekToken||check())finish();}
    function error(){finish(Error('O navegador não conseguiu mostrar o vídeo.'));}
    timer=setTimeout(()=>finish(Error('Tempo limite ao posicionar o quadro.')),limit);
    el.addEventListener(event,done);el.addEventListener('canplay',done);el.addEventListener('error',error,{once:true});poll=setInterval(done,100);
  });
}
async function gotoFrame(g,resume=false){
  const p=point(g);if(!p)return;const token=++seekToken;switching=true;
  if(!resume)pause();showSource();playhead=p.g;const changed=selected!==p.i;selected=p.i;if(changed)drawTimeline();drawPosition();controls();
  try{
    const a=media.get(p.c.asset);if(!a)throw Error('Fonte não encontrada.');
    if(currentAsset!==a.id){video.pause();currentAsset=a.id;video.src=a.url;video.load();await waitEvent(video,'loadedmetadata',()=>video.readyState>=1,token);}
    if(token!==seekToken)return;
    // Seek within the target frame, not exactly on a boundary.
    const target=Math.min(Math.max(0,video.duration-.001),(p.local+0.15)/fps());
    if(!Number.isFinite(target))throw Error('Duração indisponível no navegador.');
    if(Math.abs(video.currentTime-target)>.001||video.readyState<2){video.currentTime=target;await waitEvent(video,'seeked',()=>!video.seeking&&video.readyState>=2,token);}
    if(token!==seekToken)return;
    if(resume&&playing){await video.play();syncMusic(true);}
    else syncMusic(true);
  }catch(e){if(token===seekToken){pause();status(e.message+' Verifique o codec do navegador.');}}
  finally{if(token===seekToken)switching=false;}
}
function syncMusic(force=false){
  video.volume=Math.min(1,+$('originalVolume').value/100);
  if(!music){audio.pause();return;}
  audio.volume=Math.min(1,+$('musicVolume').value/100);audio.loop=$('musicLoop').checked;
  if(!Number.isFinite(audio.duration)||audio.duration<=0)return;
  const t=playhead/fps();if(!audio.loop&&t>=audio.duration){audio.pause();return;}
  const expected=audio.loop?t%audio.duration:t;
  if(force||Math.abs(audio.currentTime-expected)>.4){try{audio.currentTime=expected;}catch{}}
  if(playing&&audio.paused)audio.play().catch(()=>{});else if(!playing)audio.pause();
}
async function togglePlay(){
  if(!clips.length||busy)return;if(playing){pause();return;}
  showSource();if(playhead>=total()-1){await gotoFrame(0);}
  playing=true;$('playTimeline').textContent='Ⅱ';
  try{if(video.readyState<2||currentAsset!==clips[selected]?.asset)await gotoFrame(playhead,true);else{await video.play();syncMusic(true);}}
  catch(e){pause();status('Não foi possível reproduzir: '+e.message);}
}
function playbackTick(){
  if(playing&&!switching&&selected>=0&&clips[selected]){
    const c=clips[selected],f=Math.floor(video.currentTime*fps()+.001);
    if(video.ended||f>=c.end){
      if(selected+1>=clips.length){playhead=total()-1;pause();drawPosition();}
      else void gotoFrame(firstFrame(selected+1),true);
    }else{
      playhead=firstFrame(selected)+Math.max(0,f-c.start);drawPosition();syncMusic();
    }
  }
  syncLive();syncCompare();requestAnimationFrame(playbackTick);
}
function restoreOptions(){return {brightness:+$('restoreBrightness').value,contrast:+$('restoreContrast').value,saturation:+$('restoreSaturation').value,denoise:+$('denoise').value,sharp:+$('restoreSharp').value,deinterlace:$('deinterlace').checked,stabilize:$('stabilize').checked,flicker:$('flicker').checked};}
function updateRestore(){
  if(compare){showSource();status('Ajustes alterados. Gere outra amostra para comparar.');}
  const r=restoreOptions();$('brightnessVal').textContent=r.brightness;$('contrastVal').textContent=r.contrast+'%';$('saturationVal').textContent=r.saturation+'%';$('sharpVal').textContent=r.sharp+'%';
  // CSS approximation only. The server-generated sample uses the actual FFmpeg filters.
  const f='brightness('+(100+r.brightness)+'%) contrast('+r.contrast+'%) saturate('+r.saturation+'%)';video.style.filter=restoreMode()?'none':f;live.style.filter=f;
}
function setRestore(o){for(const [id,k] of [['restoreBrightness','brightness'],['restoreContrast','contrast'],['restoreSaturation','saturation'],['denoise','denoise'],['restoreSharp','sharp']])$(id).value=o[k];for(const k of ['deinterlace','stabilize','flicker'])$(k).checked=!!o[k];updateRestore();}
async function request(endpoint,body,headers={}){
  if(endpoint==='import-video')return CBTMediaWeb.load(body,fps(),aborter?.signal,'video');
  if(endpoint==='import-audio')return CBTMediaWeb.load(body,fps(),aborter?.signal,'audio');
  if(endpoint==='render')return CBTMediaWeb.render(JSON.parse(body),aborter?.signal,status);
  throw Error('Este processamento exige a edição local.');
}
function release(id){if(!id)return;owned.delete(id);CBTMediaWeb.release(id);}
function keep(a){owned.add(a.id);return a;}
async function importVideos(files){
  if(busy||!serverOK||!files.length)return;pause();setBusy(true);aborter=new AbortController();let added=0;
  try{for(const file of files){if(aborter.signal.aborted)throw Error('Importação cancelada.');
      status('Lendo '+file.name+' localmente…');
      const a=keep(await request('import-video',file,{'Content-Type':'application/octet-stream','X-CBT-FPS':String(fps())}));a.name=file.name;media.set(a.id,a);
      remember();clips.push(newClip(a));added++;if(selected<0)selected=0;draw();
    }status(added+' vídeo(s) importado(s).');}
  catch(e){status(aborter?.signal.aborted?'Importação cancelada.':e.message);}
  finally{setBusy(false);draw();if(clips.length)void gotoFrame(playhead);}
}
async function importMusic(file){
  if(!file||busy||!serverOK)return;pause();setBusy(true);aborter=new AbortController();
  try{status('Importando música…');const a=keep(await request('import-audio',file,{'Content-Type':'application/octet-stream'}));a.name=file.name;
    const old=music?.id;audio.pause();audio.src=a.url;audio.load();music=a;if(old)release(old);status('Trilha sonora disponível. Ajuste os volumes.');
  }catch(e){status(aborter?.signal.aborted?'Importação cancelada.':e.message);}finally{setBusy(false);draw();}
}
function bodyForRender(preview=false,neural=false){
  const p=point(playhead);const subset=preview&&p?[{...p.c,start:p.local,end:Math.min(p.c.end,p.local+(neural?12:5*fps()))}]:clips;
  return {fps:fps(),clips:subset.map(c=>({asset:c.asset,start:c.start,end:c.end})),music:preview?null:music?.id||null,orig:preview?100:+$('originalVolume').value,musicVolume:+$('musicVolume').value,loop:$('musicLoop').checked,fade:+$('musicFade').value,sceneFade:!preview&&$('sceneFade').checked,restore:restoreOptions(),resolution:neural?'original':$('outputSize').value,preview};
}
async function renderVideo(preview=false,neural=false){
  if(busy||!clips.length)return;pause();showSource();setBusy(true);aborter=new AbortController();const p=point(playhead);let intermediate=null,timer;
  try{
    status(preview?'Gerando amostra restaurada de até 5 segundos…':'Exportando cenas e áudio no navegador. Mantenha a aba aberta.');
    let a=keep(await request('render',JSON.stringify(bodyForRender(preview,neural)),{'Content-Type':'application/json'}));
    if(neural){
      intermediate=a.id;$('aiProgress').hidden=false;$('aiProgress').value=0;
      status('Motor neural processando quadro a quadro…');
      timer=setInterval(async()=>{try{const r=await fetch('/api/studio/ai-progress');const d=await r.json();if(d.total){$('aiProgress').max=d.total;$('aiProgress').value=d.done;status('IA: '+d.done+' / '+d.total+' quadros · '+d.width+' × '+d.height+(d.done?' · estimativa restante '+Math.ceil((Date.now()-d.start)/1000/d.done*(d.total-d.done))+' s':''));}}catch{}},1000);
      a=keep(await request('ai-restore',JSON.stringify({asset:a.id,cap:+$('aiCap').value,strength:+$('aiStrength').value,threads:2,preview}),{'Content-Type':'application/json'}));
    }
    if(preview){
      const old=previewId;previewId=a.id;showComparison(a,p,neural?'RESTAURADO · IA 3× ('+a.width+' × '+a.height+')':'RESTAURADO · COR WEB');if(old)release(old);
      status('Amostra pronta. Use os controles para comparar os dois vídeos no mesmo instante.');
    }else if(neural){const old=aiExportId;aiExportId=a.id;$('aiDownload').href='/api/studio/download/'+a.id;$('aiDownload').hidden=false;if(old)release(old);status('Vídeo com IA pronto. Baixe no painel de restauração.');
    }else{
      const old=exportId;exportId=a.id;$('downloadLink').href=a.url;$('downloadLink').download='CBT_video.'+(a.mime.includes('mp4')?'mp4':'webm');$('downloadArea').hidden=false;if(old)release(old);
      location.hash='#edicao';status('Exportação pronta. Clique em Baixar resultado.');
    }
  }catch(e){status(aborter?.signal.aborted?'Processamento cancelado.':e.message);}finally{clearInterval(timer);$('aiProgress').hidden=true;if(intermediate)release(intermediate);setBusy(false);controls();}
}
function resetProject(){
  if(busy||!serverOK)return;if((clips.length||music)&&!confirm('Limpar o projeto e os arquivos temporários desta sessão? Exporte antes se necessário.'))return;
  pause();sampleVideo.pause();sampleVideo.removeAttribute('src');sampleVideo.load();audio.removeAttribute('src');audio.load();emptyPreview();
  for(const id of [...owned])release(id);media.clear();clips=[];selected=-1;playhead=0;history=[];future=[];clipboard=null;music=null;previewId=exportId=null;showSource();
  $('downloadArea').hidden=true;$('aiDownload').hidden=true;aiExportId=null;setRestore({brightness:0,contrast:100,saturation:100,denoise:0,sharp:0});draw();status('Novo projeto.');
}
function changeTab(){const restore=restoreMode();pause();document.querySelector('.studio-layout').classList.toggle('restore-mode',restore);$('restoredPane').hidden=!restore;showSource();updateRestore();$('restorePanel').hidden=!restore;$('editPanel').hidden=restore;$('restoreTab').classList.toggle('active',restore);$('editTab').classList.toggle('active',!restore);}
$('addVideo').onclick=$('addBin').onclick=()=>$('sourceFiles').click();$('sourceFiles').onchange=()=>{const files=Array.from($('sourceFiles').files);$('sourceFiles').value='';void importVideos(files);};
$('addMusic').onclick=()=>$('musicFile').click();$('musicFile').onchange=()=>{const file=$('musicFile').files[0];$('musicFile').value='';void importMusic(file);};
$('monitor').ondragover=e=>e.preventDefault();$('monitor').ondrop=e=>{e.preventDefault();void importVideos(Array.from(e.dataTransfer.files));};
$('removeMusic').onclick=()=>{if(!music)return;audio.pause();audio.removeAttribute('src');audio.load();release(music.id);music=null;draw();};
$('newProject').onclick=resetProject;$('undoTimeline').onclick=()=>undo();$('redoTimeline').onclick=()=>undo(true);
$('splitClip').onclick=()=>{const p=point(playhead);if(!p||p.local<=p.c.start||p.local>=p.c.end){status('Posicione o quadro dentro da cena, após seu início.');return;}mutate(()=>{clips.splice(p.i,1,{...p.c,end:p.local},{...p.c,id:clipID(),start:p.local});selected=p.i+1;});};
$('copyClip').onclick=()=>{if(clips[selected]){clipboard={...clips[selected]};status('Cena copiada.');controls();}};
$('cutClip').onclick=()=>{if(clips[selected]){clipboard={...clips[selected]};mutate(()=>clips.splice(selected,1));}};
$('pasteClip').onclick=()=>{if(clipboard&&media.has(clipboard.asset))mutate(()=>{const i=selected+1;clips.splice(i,0,{...clipboard,id:clipID()});selected=i;});};
$('deleteClip').onclick=()=>{if(clips[selected])mutate(()=>clips.splice(selected,1));};
$('moveLeft').onclick=()=>{if(selected>0)mutate(()=>{[clips[selected-1],clips[selected]]=[clips[selected],clips[selected-1]];selected--;});};
$('moveRight').onclick=()=>{if(selected<clips.length-1)mutate(()=>{[clips[selected+1],clips[selected]]=[clips[selected],clips[selected+1]];selected++;});};
$('applyTrim').onclick=()=>{const c=clips[selected];if(!c)return;const start=+$('clipStart').value,end=+$('clipEnd').value;if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>media.get(c.asset).frames){status('Intervalo de quadros inválido.');return;}mutate(()=>Object.assign(c,{start,end}));};
$('prevFrame').onclick=()=>{pause();void gotoFrame(playhead-1);};$('nextFrame').onclick=()=>{pause();void gotoFrame(playhead+1);};$('playTimeline').onclick=togglePlay;
$('timelineSeek').oninput=()=>{pause();void gotoFrame(+$('timelineSeek').value);};
$('originalVolume').oninput=()=>{$('originalVal').textContent=$('originalVolume').value+'%';syncMusic();};$('musicVolume').oninput=()=>{$('musicVal').textContent=$('musicVolume').value+'%';syncMusic();};$('musicLoop').onchange=()=>syncMusic(true);
for(const id of ['restoreBrightness','restoreContrast','restoreSaturation','denoise','restoreSharp','deinterlace','stabilize','flicker'])$(id).oninput=updateRestore;
$('oldFilm').onclick=()=>setRestore({brightness:2,contrast:106,saturation:108,denoise:1,sharp:20,deinterlace:false,stabilize:false,flicker:true});
$('resetRestore').onclick=()=>setRestore({brightness:0,contrast:100,saturation:100,denoise:0,sharp:0});
$('makeSample').onclick=()=>renderVideo(true);$('aiSample').onclick=()=>renderVideo(true,true);$('aiFull').onclick=()=>{if(confirm('O processamento neural completo pode levar horas. Continuar?'))renderVideo(false,true);};$('exportVideo').onclick=()=>renderVideo(false);$('sourceView').onclick=()=>{showSource();void gotoFrame(playhead);};
$('cancelJob').onclick=()=>{aborter?.abort();status('Cancelando…');};$('goRestore').onclick=()=>location.hash='#restauracao';
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(e=>status(e.message));else document.documentElement.requestFullscreen().catch(e=>status(e.message));};
window.addEventListener('hashchange',changeTab);
for(const nav of document.querySelectorAll('.app-tabs a[href="index.html"], .app-tabs a[href="animacao.html"]'))nav.addEventListener('click',e=>{if((clips.length||busy)&&!confirm('O projeto atual está em memória. Sair da aba de vídeo e liberar as mídias temporárias?'))e.preventDefault();});
window.addEventListener('pagehide',()=>{pause();aborter?.abort();for(const id of [...owned])release(id);});
document.addEventListener('keydown',e=>{if(busy||['INPUT','SELECT','TEXTAREA','BUTTON','A'].includes(e.target.tagName))return;if(e.key==='ArrowLeft'){e.preventDefault();$('prevFrame').click();}else if(e.key==='ArrowRight'){e.preventDefault();$('nextFrame').click();}else if(e.code==='Space'){e.preventDefault();$('playTimeline').click();}else if(e.ctrlKey&&e.key==='z'){e.preventDefault();undo(e.shiftKey);}});
function init(){
  serverOK=true;aiOK=false;changeTab();draw();updateRestore();requestAnimationFrame(playbackTick);
  $('aiStatus').textContent='IA neural exige a edição local V1.2 e recursos ONNX.';
  for(const id of ['denoise','restoreSharp','deinterlace','stabilize','flicker']){
    $(id).disabled=true;$(id).title='Filtro disponível apenas na edição local.';
  }
  const format=CBTMediaWeb.mime();$('exportVideo').textContent='⬇ Exportar '+(format.includes('mp4')?'MP4':'WebM');
  if(!format)$('exportVideo').title='Gravação não suportada neste navegador.';
  status('Pronto. Importe um vídeo MP4 ou WebM diretamente do dispositivo.');
}
init();
