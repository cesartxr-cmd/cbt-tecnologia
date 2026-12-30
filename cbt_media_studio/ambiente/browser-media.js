/* CBT Media Studio Web — arquivos Blob locais, decodificação nativa e gravação Canvas.
   Nenhum arquivo de mídia é enviado ao servidor. */
window.CBTMediaWeb=(()=>{
  'use strict';
  const assets=new Map();
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  const id=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();
  const check=signal=>{if(signal?.aborted)throw Error('Operação cancelada.');};
  function wait(el,event,condition,signal,timeout=15000){
    return new Promise((resolve,reject)=>{
      let timer,poll;
      const finish=e=>{clearTimeout(timer);clearInterval(poll);el.removeEventListener(event,test);el.removeEventListener('error',error);signal?.removeEventListener('abort',abort);e?reject(e):resolve();};
      const test=()=>{if(condition())finish();};
      const error=()=>finish(Error('Codec não suportado pelo navegador. Tente MP4 H.264/AAC ou WebM VP8/VP9.'));
      const abort=()=>finish(Error('Operação cancelada.'));
      el.addEventListener(event,test);el.addEventListener('error',error);signal?.addEventListener('abort',abort,{once:true});
      timer=setTimeout(()=>finish(Error('Não foi possível ler a mídia no tempo limite. Verifique o codec.')),timeout);poll=setInterval(test,100);if(signal?.aborted)abort();else test();
    });
  }
  function store(blob,info){const a={id:id(),url:URL.createObjectURL(blob),mime:blob.type,...info};assets.set(a.id,a);return a;}
  function release(key){const a=assets.get(key);if(a){URL.revokeObjectURL(a.url);assets.delete(key);}}
  async function load(file,fps,signal,kind='video'){
    const el=document.createElement(kind);el.preload='auto';el.muted=true;
    const url=URL.createObjectURL(file);el.src=url;
    try {
      await wait(el,'loadeddata',()=>el.readyState>=2,signal);
      if(!Number.isFinite(el.duration)||el.duration<=0||kind==='video'&&(!el.videoWidth||!el.videoHeight))throw Error('O arquivo não contém vídeo decodificável e duração válida.');
      return store(file,{name:file.name,width:el.videoWidth||0,height:el.videoHeight||0,duration:el.duration,frames:Math.max(1,Math.ceil(el.duration*fps)),fps});
    }finally{el.removeAttribute('src');el.load();URL.revokeObjectURL(url);}
  }
  const choices=['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
  const mime=()=>typeof MediaRecorder==='undefined'?'':choices.find(x=>MediaRecorder.isTypeSupported(x))||'';
  async function render(o,signal,notify){
    if(!mime()||!HTMLCanvasElement.prototype.captureStream)throw Error('Exportação não suportada neste navegador.');
    const first=assets.get(o.clips[0]?.asset);if(!first)throw Error('Nenhuma cena selecionada.');
    const sizes={'480-43':[640,480],'720-43':[960,720],'720-169':[1280,720],'1080-43':[1440,1080],'1080-169':[1920,1080]};
    const [w,h]=sizes[o.resolution]||[Math.max(2,first.width&~1),Math.max(2,first.height&~1)];
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
    const el=document.createElement('video');el.playsInline=true;el.preload='auto';
    const music=document.createElement('audio'), ac=new AudioContext(), dest=ac.createMediaStreamDestination();
    const vg=ac.createGain(),mg=ac.createGain();ac.createMediaElementSource(el).connect(vg).connect(dest);ac.createMediaElementSource(music).connect(mg).connect(dest);
    vg.gain.value=o.orig/100;mg.gain.value=o.musicVolume/100;
    await ac.resume();
    const stream=c.captureStream(o.fps);for(const t of dest.stream.getAudioTracks())stream.addTrack(t);
    const chunks=[],rec=new MediaRecorder(stream,{mimeType:mime(),videoBitsPerSecond:5000000});
    const done=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=()=>resolve(new Blob(chunks,{type:rec.mimeType}));rec.onerror=e=>reject(e.error||Error('Falha ao gravar vídeo.'));});
    const duration=o.clips.reduce((n,x)=>n+(x.end-x.start)/o.fps,0);
    let elapsed=0, recording=false;
    const r=o.restore||{};
    function draw(t,sceneLen){
      ctx.filter='none';ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
      const s=Math.min(w/el.videoWidth,h/el.videoHeight),dw=el.videoWidth*s,dh=el.videoHeight*s;
      ctx.filter='brightness('+(100+(r.brightness||0))+'%) contrast('+(r.contrast??100)+'%) saturate('+(r.saturation??100)+'%)';
      ctx.globalAlpha=o.sceneFade?Math.min(1,t/.3,(sceneLen-t)/.3):1;
      ctx.drawImage(el,(w-dw)/2,(h-dh)/2,dw,dh);ctx.globalAlpha=1;ctx.filter='none';
    }
    try{
      if(o.music){const a=assets.get(o.music);if(a){music.src=a.url;music.loop=o.loop;await wait(music,'loadeddata',()=>music.readyState>=2,signal);}}
      for(const clip of o.clips){
        check(signal);const a=assets.get(clip.asset);if(!a)throw Error('Uma fonte foi removida.');
        if(el.src!==a.url){el.src=a.url;await wait(el,'loadeddata',()=>el.readyState>=2,signal);}
        const start=clip.start/o.fps,end=Math.min(a.duration,clip.end/o.fps),len=end-start;
        if(len<=0)continue;
        el.currentTime=start;await wait(el,'seeked',()=>!el.seeking&&el.readyState>=2,signal);
        draw(0,len);
        if(!recording){rec.start(250);recording=true;}else rec.resume();
        await el.play();if(music.src&&music.paused&&(!music.ended||music.loop))await music.play();
        let last=performance.now(),lastTime=el.currentTime;
        while(!el.ended&&el.currentTime<end){
          check(signal);const t=Math.max(0,el.currentTime-start);draw(t,len);
          if(o.fade>0)mg.gain.value=o.musicVolume/100*Math.max(0,Math.min(1,(elapsed+t)/o.fade,(duration-elapsed-t)/o.fade));
          notify('Exportando localmente · '+Math.min(99,Math.round((elapsed+t)/duration*100))+'%');
          if(el.currentTime>lastTime+.002){lastTime=el.currentTime;last=performance.now();}else if(performance.now()-last>12000)throw Error('Decodificação interrompida.');
          await delay(1000/o.fps/2);
        }
        el.pause();music.pause();elapsed+=len;if(rec.state==='recording')rec.pause();
      }
      check(signal);if(!recording)throw Error('Nenhum quadro gravado.');rec.stop();const blob=await done;
      if(!blob.size)throw Error('O navegador não produziu vídeo.');return store(blob,{width:w,height:h,duration,frames:Math.round(duration*o.fps),fps:o.fps});
    }finally{
      el.pause();music.pause();if(rec.state!=='inactive')rec.stop();stream.getTracks().forEach(t=>t.stop());el.removeAttribute('src');music.removeAttribute('src');await ac.close();
    }
  }
  return {load,release,render,assets,mime};
})();
