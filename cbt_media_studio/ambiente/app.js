/* CBT Media Studio — editor local, histórico e exportação. */
'use strict';
const $ = id => document.getElementById(id);
const video = $('video'), after = $('after'), before = $('before');
const knobs = [
  ['brightness','Brilho', 20, 200,100], ['contrast','Contraste',20,200,100],
  ['saturation','Saturação',0,200,100], ['warmth','Temperatura',-100,100,0],
  ['sharp','Nitidez',0,100,0], ['denoise','Suavização / ruído',0,10,0],
  ['gray','Preto e branco',0,100,0]
];
const defaults = () => Object.fromEntries(knobs.map(([k,,, ,v])=>[k,v]));
const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
const limit = (v,a,b) => Math.max(a,Math.min(b,v));
const frameWait = () => new Promise(r=>requestAnimationFrame(r));
const maxPixels = 24e6;
let type = '', original, source, originalName='', url='', state, history=[], future=[],
    view='edited', zoom=0, busy=false, cancelled=false, cropMode=false, cropStart=null,
    renderPending=false, audioCtx, audioSource, audioDest, monitor, rejectedVideo=null, videoOperation=null, remoteMedia=null;
function status(s){ $('status').textContent=s; }
function progress(v){$('progress').hidden=v==null;if(v!=null)$('progress').value=v;}
function dimensions(w,h){
  w=Math.round(w);h=Math.round(h);
  if(!Number.isFinite(w+h)||w<1||h<1||w>8192||h>8192||w*h>maxPixels)
    throw new Error('Dimensões inválidas: limite de 8192 px por lado e 24 megapixels.');
  return [w,h];
}
function fresh(w,h){return {adjust:defaults(),angle:0,flipX:1,flipY:1,w,h,start:0,end:type==='video'?video.duration:0,speed:1,mute:false};}
function snapshot(){return {source,state:structuredClone(state)};}
function remember(){ if(!state)return;history.push(snapshot());if(history.length>10)history.shift();future=[]; }
function change(fn){if(!type||busy)return;try{remember();fn();sync();schedule();}catch(e){const prev=history.pop();if(prev){source=prev.source;state=prev.state;}sync();status(e.message);}}
function undo(reverse=false){
  if(busy||!type)return;
  const from=reverse?future:history,to=reverse?history:future;
  if(!from.length)return;
  to.push(snapshot());const s=from.pop();source=s.source;state=s.state;sync();schedule();status(reverse?'Ajuste refeito.':'Ajuste desfeito.');
}
function sync(){
  if(!state)return;
  $('width').value=state.w;$('height').value=state.h;
  $('dims').textContent=state.w+' × '+state.h+' px';
  knobs.forEach(([k])=>{$(k).value=state.adjust[k];$('val-'+k).textContent=state.adjust[k];});
  if(type==='video'){
    $('start').value=state.start.toFixed(2);$('end').value=state.end.toFixed(2);
    $('speed').value=state.speed;$('mute').checked=state.mute;
    video.playbackRate=state.speed;video.muted=state.mute;
    if(monitor&&audioCtx)monitor.gain.value=state.mute?0:1;
  }
  controls();
}
function controls(){
  for(const el of document.querySelectorAll('button,input,select')){
    if(['open','open2','file','full','diagnostic','closeDiag','modnetFile','srFile','backend','convertVideo','compatFormat'].includes(el.id)||el.closest('dialog'))continue;
    el.disabled=busy||!type;
  }
  $('cancel').hidden=!busy;$('cancel').disabled=false;
  $('open').disabled=busy;$('open2').disabled=busy;$('file').disabled=busy;
  $('diagnostic').disabled=busy;$('convertVideo').disabled=busy||!rejectedVideo;$('compatFormat').disabled=busy||!rejectedVideo;
  $('undo').disabled=busy||!history.length;$('redo').disabled=busy||!future.length;
  for(const id of ['crop','remove','upscale'])$(id).disabled=busy||type!=='photo';
}
function setBusy(on){busy=on;cancelled=false;controls();if(!on)progress(null);}
function schedule(){if(renderPending||!type)return;renderPending=true;requestAnimationFrame(()=>{renderPending=false;try{render();}catch(e){if(type==='video')video.pause();status('Falha de imagem: '+e.message);}});}
function pictureSize(s){return type==='video'?[s.videoWidth,s.videoHeight]:[s.width,s.height];}
// Rendering pipeline: geometry, tonal filters, then optional local pixel processing.
function paint(target,src,s,preview=false){
  const scale=preview?Math.min(1,(type==='video'&&s.adjust.sharp?960:1500)/Math.max(s.w,s.h)):1;
  const w=Math.max(1,Math.round(s.w*scale)),h=Math.max(1,Math.round(s.h*scale));
  if(target.width!==w||target.height!==h){target.width=w;target.height=h;}
  const ctx=target.getContext('2d',{willReadFrequently:type==='photo'});
  ctx.save();ctx.clearRect(0,0,w,h);ctx.translate(w/2,h/2);
  ctx.scale(s.flipX,s.flipY);ctx.rotate(s.angle*Math.PI/180);
  const odd=Math.abs(s.angle%180)===90, dw=odd?h:w,dh=odd?w:h,a=s.adjust;
  const warm=Math.abs(a.warmth);
  // Sepia + hue rotation is a responsive warm/cool color approximation.
  ctx.filter='brightness('+a.brightness+'%) contrast('+a.contrast+'%) saturate('+a.saturation+'%) grayscale('+a.gray+'%) sepia('+(warm*.55)+'%) hue-rotate('+(a.warmth<0?warm*1.65:0)+'deg) blur('+(a.denoise*.18*scale)+'px)';
  ctx.imageSmoothingQuality='high';ctx.drawImage(src,-dw/2,-dh/2,dw,dh);ctx.restore();
  if(a.sharp){
    sharpen(ctx,w,h,a.sharp/100);
  }
}
function sharpen(ctx,w,h,strength){
  if(w<3||h<3)return;
  const im=ctx.getImageData(0,0,w,h),d=im.data,copy=new Uint8ClampedArray(d),stride=w*4;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const p=y*stride+x*4;if(copy[p+3]<250||copy[p-4+3]<250||copy[p+4+3]<250||copy[p-stride+3]<250||copy[p+stride+3]<250)continue;
    for(let k=0;k<3;k++){const i=p+k;d[i]=copy[i]+strength*.65*(4*copy[i]-copy[i-4]-copy[i+4]-copy[i-stride]-copy[i+stride]);}
  }
  ctx.putImageData(im,0,0);
}
function render(){
  if(!type||!state||(type==='video'&&(video.readyState<2||!video.videoWidth||!video.videoHeight)))return;
  const src=type==='video'?video:source;
  paint(after,src,state,true);
  if(view!=='edited'){
    const orig=type==='video'?video:original,[w,h]=pictureSize(orig),s=fresh(w,h);
    paint(before,orig,s,true);
  }
  if(type==='video'){
    $('seek').value=video.currentTime;$('time').textContent=fmt(video.currentTime)+' / '+fmt(video.duration);
    if(!busy && video.currentTime>=state.end&&!video.paused)video.pause();
  }
  if(zoom)applyZoom();
}
function fmt(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');}
function selectView(v){
  view=v;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));
  $('beforePane').hidden=v==='edited';$('afterPane').hidden=v==='original';
  if(v==='original')stopCrop();schedule();
}
function applyZoom(){
  for(const c of [before,after]){
    c.classList.toggle('zoomed',zoom!==0);
    c.style.width=zoom?Math.round(c.width*zoom)+'px':'';
    c.style.height=zoom?Math.round(c.height*zoom)+'px':'';
  }
}
function releaseMedia(path){if(path&&/^\/api\/media\/[a-f0-9-]{36}$/.test(path))fetch(path,{method:'DELETE',headers:{'X-CBT-Convert':'1'},keepalive:true}).catch(()=>{});}
function cleanup(){ const previousRemote=remoteMedia;remoteMedia=null;rejectedVideo=null;video.classList.remove('loading-video');$('videoProblem').hidden=true;type='';video.pause();video.removeAttribute('src');video.load();if(url?.startsWith('blob:'))URL.revokeObjectURL(url);releaseMedia(previousRemote);url='';original=source=state=null;history=[];future=[];stopCrop();$('drop').hidden=false;$('views').hidden=true;$('videoControls').hidden=true;$('videoExport').hidden=true;$('photoFormatLabel').hidden=false;$('qualityLabel').hidden=false;$('kind').textContent='Nenhum arquivo';$('dims').textContent='';$('metadata').textContent='Abra uma foto ou vídeo.';controls();}
async function load(file,converted=null,originalFile=file){
  if(!file||busy)return;
  const isVideo=file.type.startsWith('video/')||/\.(mp4|webm|mov|mkv|avi|m4v|mpeg|mpg|ts|mts|m2ts|vob)$/i.test(file.name);
  const isPhoto=file.type.startsWith('image/')||/\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name);
  if(!isVideo&&!isPhoto){status('Formato não reconhecido.');return;}
  cleanup();
  if(!converted&&/\.vob$/i.test(file.name)){
    rejectedVideo=file;
    $('videoProblemText').textContent='VOB (DVD): converta localmente para MP4 ou WebM para editar imagem e áudio. Arquivo: '+file.name+'.';
    $('videoProblem').hidden=false;
    status('VOB selecionado. Clique em Converter e abrir.');
    controls();return;
  }
  setBusy(true);
  try{
    originalName=originalFile.name.replace(/\.[^.]+$/,'');remoteMedia=converted?.url||null;url=remoteMedia||URL.createObjectURL(file);
    if(isVideo){
      videoOperation=new AbortController();
      video.classList.add('loading-video');
      status('Aguardando o primeiro quadro de vídeo…');
      const info=await CBT_VIDEO.readVideo(video,url,{signal:videoOperation.signal,onStatus:status});
      video.classList.remove('loading-video');
      if(!info.width||!info.height)throw new Error('Dimensões do vídeo indisponíveis.');
      type='video';let k=Math.min(1,1920/Math.max(info.width,info.height));state=fresh(Math.max(1,Math.round(info.width*k)),Math.max(1,Math.round(info.height*k)));
      $('seek').max=video.duration;$('videoControls').hidden=false;$('videoExport').hidden=false;$('photoFormatLabel').hidden=true;
      $('qualityLabel').hidden=true;
    }else{
      const im=new Image();im.src=url;await im.decode();dimensions(im.naturalWidth,im.naturalHeight);
      original=canvas(im.naturalWidth,im.naturalHeight);original.getContext('2d').drawImage(im,0,0);
      source=original;type='photo';state=fresh(source.width,source.height);
    }
    $('kind').textContent=type==='photo'?'Foto':'Vídeo';
    $('metadata').textContent=file.name+' · '+(file.size/1048576).toFixed(2)+' MB'+(isVideo?' · '+video.videoWidth+' × '+video.videoHeight+' px · '+fmt(video.duration):'');
    $('drop').hidden=true;$('views').hidden=false;zoom=0;applyZoom();selectView('edited');sync();status('Arquivo aberto. Nenhuma mídia enviada.');
  }catch(e){
    cleanup();status(e.message);
    if(isVideo&&!cancelled){
      // Retain the original source, never re-encode a failed temporary output.
      rejectedVideo=originalFile;
      if(converted)$('compatFormat').value=converted.format==='mp4'?'webm':'mp4';
      $('videoProblemText').textContent=e.message+' Arquivo original: '+originalFile.name+(converted?' · conversão '+converted.format.toUpperCase()+' não abriu. O outro formato foi selecionado.':'');
      $('videoProblem').hidden=false;
    }
  }finally{videoOperation=null;setBusy(false);schedule();}
}
async function convertRejectedVideo(){
  $('videoProblemText').textContent='O navegador não consegue decodificar este formato. Converta-o na edição local CBT Media Studio (FFmpeg) para MP4 H.264/AAC ou WebM; depois abra o resultado aqui.';
}
function exportCanvas(c,mime='image/png',quality=.92){
  return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('Falha ao gerar imagem.')),mime,quality));
}
function download(blob,name){
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function fullPhoto(){const c=canvas(state.w,state.h);paint(c,source,state);return c;}
async function photoExport(frame=false){
  const c=frame?canvas(state.w,state.h):fullPhoto();
  if(frame)paint(c,video,state);
  const mime=frame?'image/png':$('format').value;
  let out=c;if(mime==='image/jpeg'){out=canvas(c.width,c.height);const ctx=out.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(c,0,0);}
  const b=await exportCanvas(out,mime,+$('quality').value/100);
  const ext=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[b.type]||'png';
  download(b,originalName+(frame?'-quadro':'-editada')+'.'+ext);status('Arquivo exportado: '+ext.toUpperCase());
}
function waitSeek(t){
  if(Math.abs(video.currentTime-t)<.005&&video.readyState>=2&&!video.seeking)return Promise.resolve();
  return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{video.removeEventListener('seeked',done);reject(new Error('Falha ao buscar quadro.'));},10000);
    function done(){clearTimeout(timeout);resolve();}video.addEventListener('seeked',done,{once:true});video.currentTime=t;});
}
async function prepareAudio(){
  if(!audioCtx){audioCtx=new AudioContext();audioSource=audioCtx.createMediaElementSource(video);audioDest=audioCtx.createMediaStreamDestination();monitor=audioCtx.createGain();audioSource.connect(audioDest);audioSource.connect(monitor);monitor.connect(audioCtx.destination);}
  await audioCtx.resume();monitor.gain.value=0;
}
async function videoExport(){
  if(!window.MediaRecorder||!after.captureStream)throw new Error('Exportação de vídeo indisponível neste navegador.');
  const choices=$('videoFormat').value==='mp4'?['video/mp4;codecs=avc1.420034,mp4a.40.2','video/mp4']:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mime=choices.find(x=>MediaRecorder.isTypeSupported(x));
  if(!mime)throw new Error('Formato não suportado. Tente WebM.');
  if(state.w*state.h>4096*2160)throw new Error('Para vídeo, reduza as dimensões para no máximo 4096 × 2160 pixels de área.');
  const savedTime=video.currentTime, oldMute=video.muted;
  video.pause();setBusy(true);let recorder,stream,timer,raf=0,renderError, chunks=[];
  try{
    const s=structuredClone(state), c=canvas(s.w,s.h);
    if(!s.mute)await prepareAudio();
    await waitSeek(s.start);video.playbackRate=s.speed;
    video.muted=s.mute;
    paint(c,video,s);stream=c.captureStream(+$('fps').value);
    if(!s.mute)audioDest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
    recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:+$('bitrate').value});
    const stopped=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=resolve;recorder.onerror=e=>reject(e.error||new Error('Erro no gravador.'));});
    const stop=()=>{if(recorder.state!=='inactive')recorder.stop();video.pause();};
    const tick=()=>{if(cancelled||video.ended||video.currentTime>=s.end){stop();return;}
      try{paint(c,video,s);progress(limit(100*(video.currentTime-s.start)/(s.end-s.start),0,100));raf=requestAnimationFrame(tick);}catch(e){renderError=e;stop();}};
    recorder.start(500);await video.play();status('Exportando em tempo real. Mantenha esta aba visível.');tick();
    // Safety timer also detects a stalled/backgrounded source.
    timer=setTimeout(()=>{cancelled=true;stop();}, ((s.end-s.start)/s.speed+30)*1000);
    await stopped;
    if(renderError)throw renderError;
    if(cancelled){status('Exportação cancelada.');return;}
    const blob=new Blob(chunks,{type:recorder.mimeType||mime});if(!blob.size)throw new Error('O gravador não produziu dados.');
    download(blob,originalName+'-editado.'+(mime.startsWith('video/mp4')?'mp4':'webm'));status('Vídeo exportado.');
  }finally{
    clearTimeout(timer);cancelAnimationFrame(raf);if(recorder&&recorder.state!=='inactive')recorder.stop();
    stream?.getVideoTracks().forEach(t=>t.stop());video.pause();video.muted=oldMute;
    if(monitor)monitor.gain.value=oldMute?0:1;
    try{await waitSeek(savedTime);}catch{}setBusy(false);sync();schedule();
  }
}
function stopCrop(){cropMode=false;cropStart=null;$('cropBox').hidden=true;after.classList.remove('cropping');$('crop').textContent='▣ Recortar foto';}
function cropPoint(e){const r=after.getBoundingClientRect();return {x:limit((e.clientX-r.left)/r.width,0,1),y:limit((e.clientY-r.top)/r.height,0,1)};}
function showCrop(p){const r=after.getBoundingClientRect(),parent=$('afterPane').getBoundingClientRect(),b=$('cropBox');b.hidden=false;Object.assign(b.style,{left:(r.left-parent.left+Math.min(p.x,cropStart.x)*r.width+$('afterPane').scrollLeft)+'px',top:(r.top-parent.top+Math.min(p.y,cropStart.y)*r.height+$('afterPane').scrollTop)+'px',width:Math.abs(p.x-cropStart.x)*r.width+'px',height:Math.abs(p.y-cropStart.y)*r.height+'px'});}
function cropEnd(e){if(!cropStart)return;const p=cropPoint(e),x=Math.round(Math.min(p.x,cropStart.x)*state.w),y=Math.round(Math.min(p.y,cropStart.y)*state.h),w=Math.round(Math.abs(p.x-cropStart.x)*state.w),h=Math.round(Math.abs(p.y-cropStart.y)*state.h);stopCrop();
  if(w<2||h<2){status('Recorte cancelado: área pequena.');return;}
  change(()=>{const old=fullPhoto();source=canvas(w,h);source.getContext('2d').drawImage(old,x,y,w,h,0,0,w,h);state=fresh(w,h);});status('Recorte aplicado.');}
function init(){
  for(const [k,label,min,max,v] of knobs){const d=document.createElement('div');d.className='slider';d.innerHTML='<label for="'+k+'">'+label+' <output id="val-'+k+'">'+v+'</output></label><input id="'+k+'" type="range" min="'+min+'" max="'+max+'" value="'+v+'">';$('sliders').append(d);
    const input=$(k);let started=false;function begin(){if(!started&&type&&!busy){remember();started=true;}}input.addEventListener('pointerdown',begin);input.addEventListener('keydown',begin);input.oninput=()=>{begin();if(!state||busy)return;state.adjust[k]=+input.value;$('val-'+k).textContent=input.value;schedule();controls();};input.onchange=()=>{started=false;};input.onblur=()=>{started=false;};}
  $('convertVideo').onclick=convertRejectedVideo;
  $('open').onclick=$('open2').onclick=()=>$('file').click();
  $('file').onchange=()=>{load($('file').files[0]);$('file').value='';};
  $('stage').ondragover=e=>e.preventDefault();$('stage').ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0]);};
  $('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);
  $('reset').onclick=()=>change(()=>{source=original;const [w,h]=pictureSize(type==='photo'?original:video);const k=type==='video'?Math.min(1,1920/Math.max(w,h)):1;state=fresh(Math.round(w*k),Math.round(h*k));});
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){status('Tela cheia indisponível: '+e.message);}};
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.view));
  $('fit').onclick=()=>{zoom=0;applyZoom();};$('zoomIn').onclick=()=>{zoom=limit(zoom?zoom*1.25:1,0.25,4);applyZoom();};$('zoomOut').onclick=()=>{zoom=limit(zoom?zoom/1.25:.75,.25,4);applyZoom();};
  document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>change(()=>{const a=b.dataset.action;if(a==='left'||a==='right'){state.angle=(state.angle+(a==='left'?-90:90))%360;[state.w,state.h]=[state.h,state.w];}else state[a]*=-1;}));
  $('width').oninput=()=>{if($('ratio').checked&&state)$('height').value=Math.round(+$('width').value*state.h/state.w);};
  $('height').oninput=()=>{if($('ratio').checked&&state)$('width').value=Math.round(+$('height').value*state.w/state.h);};
  $('resize').onclick=()=>change(()=>{[state.w,state.h]=dimensions(+$('width').value,+$('height').value);});
  $('crop').onclick=()=>{if(type!=='photo')return;if(cropMode){stopCrop();return;}selectView('edited');$('fit').click();cropMode=true;after.classList.add('cropping');$('crop').textContent='Cancelar recorte';status('Arraste sobre a imagem para selecionar a área.');};
  after.onpointerdown=e=>{if(cropMode){e.preventDefault();after.setPointerCapture(e.pointerId);cropStart=cropPoint(e);showCrop(cropStart);}};
  after.onpointermove=e=>{if(cropStart)showCrop(cropPoint(e));};after.onpointerup=cropEnd;after.onpointercancel=stopCrop;
  document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>change(()=>{state.adjust=Object.assign(defaults(),({natural:{},vivid:{contrast:115,saturation:135,sharp:15},mono:{gray:100,contrast:115},warm:{warmth:35,saturation:112}})[b.dataset.preset]);}));
  $('auto').onclick=()=>change(()=>{const c=canvas(80,80),ctx=c.getContext('2d');ctx.drawImage(type==='video'?video:source,0,0,80,80);const d=ctx.getImageData(0,0,80,80).data;let sum=0,n=0,sq=0;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;let y=.299*d[i]+.587*d[i+1]+.114*d[i+2];sum+=y;sq+=y*y;n++;}const mean=sum/Math.max(1,n),sd=Math.sqrt(Math.max(0,sq/Math.max(1,n)-mean*mean));state.adjust={...defaults(),brightness:Math.round(limit(128/Math.max(30,mean)*100,78,145)),contrast:Math.round(limit(53/Math.max(12,sd)*100,90,135)),saturation:108,sharp:15};status('Melhoria convencional aplicada.');});
  $('quality').oninput=()=>$('qualityValue').textContent=$('quality').value+'%';
  $('play').onclick=async()=>{if(video.paused){if(video.currentTime<state.start||video.currentTime>=state.end)await waitSeek(state.start);if(audioCtx)await audioCtx.resume();video.play().catch(e=>status(e.message));}else video.pause();};
  video.onplay=()=>{$('play').textContent='Ⅱ';};video.onpause=()=>{$('play').textContent='▶';};
  video.onseeked=schedule;video.ontimeupdate=schedule;
  function videoLoop(){if(type==='video'&&!video.paused)schedule();requestAnimationFrame(videoLoop);}videoLoop();
  $('seek').oninput=()=>{if(!busy&&type==='video')video.currentTime=+$('seek').value;};
  function trim(a,b){if(!Number.isFinite(a+b)||a<0||b>video.duration+.005||a>=b){status('Intervalo inválido.');sync();return;}change(()=>{state.start=a;state.end=Math.min(b,video.duration);});}
  $('start').onchange=()=>trim(+$('start').value,state.end);$('end').onchange=()=>trim(state.start,+$('end').value);
  $('markIn').onclick=()=>trim(video.currentTime,state.end);$('markOut').onclick=()=>trim(state.start,video.currentTime);
  $('speed').onchange=()=>change(()=>{state.speed=+$('speed').value;});$('mute').onchange=()=>change(()=>{state.mute=$('mute').checked;});
  $('frame').onclick=()=>photoExport(true).catch(e=>status(e.message));
  $('export').onclick=async()=>{if(!type||busy)return;try{if(type==='photo'){setBusy(true);await photoExport();setBusy(false);}else await videoExport();}catch(e){setBusy(false);status(e.message);}};
  $('cancel').onclick=()=>{cancelled=true;videoOperation?.abort();status('Cancelando…');};
  $('diagnostic').onclick=async()=>{$('modelDialog').showModal();$('diagText').textContent=await CBT_AI.diagnose();};
  $('closeDiag').onclick=()=>$('modelDialog').close();
  $('modnetFile').onchange=()=>CBT_AI.select('modnet',$('modnetFile').files[0]);
  $('srFile').onchange=()=>CBT_AI.select('sr',$('srFile').files[0]);
  async function applyAI(which){
    if(type!=='photo'||busy)return;setBusy(true);status('Carregando motor e modelo local…');progress(0);
    try{const c=fullPhoto();const out=await CBT_AI.run(which,c,$('backend').value,(v,m)=>{progress(v);status(m);},()=>cancelled);if(cancelled)throw new Error('Operação cancelada.');
      remember();source=out;state=fresh(out.width,out.height);sync();schedule();status('IA aplicada. Exporte em PNG para preservar transparência.');
    }catch(e){status(e.message+' — consulte o diagnóstico e a ajuda.');}finally{setBusy(false);}
  }
  $('remove').onclick=()=>applyAI('modnet');$('upscale').onclick=()=>applyAI('sr');
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stopCrop();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();undo(e.shiftKey);}});
  controls();
}
window.addEventListener('pagehide',()=>releaseMedia(remoteMedia));
init();
