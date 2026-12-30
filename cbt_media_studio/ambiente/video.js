/* Importação de vídeo: aguarda um quadro real e tenta ativar o decodificador. */
(function(root){
  'use strict';
  function readVideo(media, url, {timeout=90000, grace=8000, signal, onStatus=()=>{}}={}){
    return new Promise((resolve,reject)=>{
      let timer,audioTimer,poll,settled=false,started=false,last='';
      const muted=media.muted;
      const events=['loadedmetadata','loadeddata','canplay','resize','timeupdate','durationchange','playing','progress'];
      function clean(){
        clearTimeout(timer);clearTimeout(audioTimer);clearInterval(poll);
        for(const event of events)media.removeEventListener(event,check);
        media.removeEventListener('error',error);signal?.removeEventListener('abort',abort);
        if(started){try{media.pause();}catch{}media.muted=muted;}
      }
      function finish(err){
        if(settled)return;settled=true;clean();
        if(err)reject(err);else resolve({width:media.videoWidth,height:media.videoHeight,duration:media.duration});
      }
      function noImage(){finish(new Error('O navegador leu o áudio, mas não disponibilizou a imagem. É possível que o codec seja incompatível.'));}
      function check(){
        if(settled)return;
        const w=media.videoWidth,h=media.videoHeight,d=media.duration,r=media.readyState;
        const details='estado '+r+'/4 · '+w+' × '+h+' px';
        if(details!==last){last=details;onStatus('Aguardando primeiro quadro · '+details);}
        if(r>=2&&w>0&&h>0){
          // WebM/stream durations can arrive later than the first frame.
          if(Number.isFinite(d)&&d>0){finish();return;}
        }else if(r>=2&&!w&&!h&&!audioTimer)audioTimer=setTimeout(()=>{if(!media.videoWidth&&!media.videoHeight)noImage();},grace);
        if(!started&&r>=1&&typeof media.play==='function'){
          started=true;media.muted=true;
          try{Promise.resolve(media.play()).catch(()=>{});}catch{}
        }
      }
      function error(){finish(new Error('Falha de decodificação (código '+(media.error?.code||'desconhecido')+'). Tente outro formato de compatibilidade.'));}
      function abort(){finish(new Error('Leitura cancelada.'));}
      for(const event of events)media.addEventListener(event,check);
      media.addEventListener('error',error);signal?.addEventListener('abort',abort,{once:true});
      if(signal?.aborted){abort();return;}
      timer=setTimeout(()=>media.readyState>=2&&!media.videoWidth?noImage():finish(new Error('Tempo de leitura excedido ('+last+'). Tente o outro formato.')),timeout);
      poll=setInterval(check,250);
      try{media.preload='auto';media.src=url;media.load();check();}catch(e){finish(e);}
    });
  }
  const serverMessage='Servidor incompatível ou antigo. Feche a janela do servidor anterior e execute iniciar.bat da V1.2. Use a aba que abrir automaticamente.';
  async function readServerJSON(response){
    // A prior server returns raw video (EBML/MP4) instead of JSON: never parse as text/JSON.
    const contentType=response.headers.get('content-type')||'';
    if(!contentType.toLowerCase().includes('application/json')){
      if(response.ok||response.status===404)throw new Error(serverMessage);
      if(contentType.toLowerCase().startsWith('text/plain'))throw new Error((await response.text()).slice(0,500));
      throw new Error(serverMessage);
    }
    let data;
    try{data=await response.json();}catch{throw new Error(serverMessage);}
    if(!response.ok)throw new Error(data?.error||serverMessage);
    return data;
  }
  async function requireServer(base='',options={}){
    let response;
    try{response=await fetch(base+'/api/versao',{cache:'no-store',...options});}
    catch(e){if(e.name==='AbortError')throw e;throw new Error('Servidor local indisponível. Execute iniciar.bat da V1.2.');}
    const info=await readServerJSON(response);
    if(info?.product!=='CBT Media Studio'||info?.protocol!==4||info?.version!=='1.2')throw new Error(serverMessage);
    return info;
  }
  const api={readVideo,readServerJSON,requireServer};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.CBT_VIDEO=api;
})(globalThis);
