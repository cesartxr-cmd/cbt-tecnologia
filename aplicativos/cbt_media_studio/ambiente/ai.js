/* Real ONNX inference adapters. No simulated IA and no external media upload. */
'use strict';
window.CBT_AI=(()=>{
  const root='recursos/onnx/', models={modnet:'modnet_photographic_portrait_matting.onnx',sr:'super-resolution-10.onnx'};
  const selected={};let loaded=null;
  function select(kind,file){if(file)selected[kind]=file;else delete selected[kind];}
  const sleep=()=>new Promise(r=>setTimeout(r,0));
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  function make(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h});}
  function script(path){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=path;s.onload=resolve;s.onerror=()=>{s.remove();reject(new Error('Runtime ONNX não encontrado em recursos/onnx.'));};document.head.append(s);});}
  async function engine(){
    if(location.protocol==='file:')throw new Error('Para IA, abra pelo iniciar.bat (localhost).');
    if(loaded)return loaded;
    loaded=(async()=>{await script(root+'ort.webgpu.min.js');const o=window.ort;if(!o?.InferenceSession)throw new Error('Runtime ONNX incompatível.');o.env.wasm.wasmPaths=new URL(root,location.href).href;o.env.wasm.numThreads=1;return o;})();
    try{return await loaded;}catch(e){loaded=null;throw e;}
  }
  async function modelBytes(kind){
    if(selected[kind])return new Uint8Array(await selected[kind].arrayBuffer());
    const res=await fetch('recursos/modelos/'+models[kind]);if(!res.ok)throw new Error('Modelo não encontrado: '+models[kind]);return new Uint8Array(await res.arrayBuffer());
  }
  async function diagnose(){
    let gpu='Não disponível';
    try{if(navigator.gpu){const a=await navigator.gpu.requestAdapter();if(a)gpu='Adaptador detectado (não garante compatibilidade ONNX)';}}catch{}
    let rt='Não verificado no modo arquivo';
    if(location.protocol!=='file:')try{const r=await fetch(root+'ort.webgpu.min.js',{method:'HEAD'});rt=r.ok?'Arquivo encontrado (inferência ainda não testada)':'Não instalado';}catch{rt='Não disponível';}
    return 'WebGPU: '+gpu+' | ONNX: '+rt+' | WASM: '+(typeof WebAssembly!=='undefined'?'disponível':'indisponível')+' | '+location.protocol;
  }
  async function run(kind,src,backend,report,cancel){
    if(!models[kind])throw new Error('Modelo desconhecido.');
    if(kind==='sr'&&(src.width*3>8192||src.height*3>8192||src.width*src.height*9>24e6))throw new Error('Saída 3× excederia 24 MP ou 8192 px por lado. Reduza a foto primeiro.');
    const ort=await engine(),bytes=await modelBytes(kind);
    const providers=backend==='auto'&&navigator.gpu?['webgpu','wasm']:['wasm'];let error;
    for(const provider of providers){
      let session;
      try{
        if(cancel())throw new Error('Operação cancelada.');
        report(3,'Inicializando ONNX · '+provider.toUpperCase());await sleep();
        session=await ort.InferenceSession.create(bytes,{executionProviders:[provider],graphOptimizationLevel:'all'});
        const infer=async(data,dims)=>{
          if(cancel())throw new Error('Operação cancelada.');
          const input=new ort.Tensor('float32',data,dims);
          let result;
          try{result=await session.run({[session.inputNames[0]]:input});const t=result[session.outputNames[0]];return {data:new Float32Array(t.data),dims:[...t.dims]};}
          finally{input.dispose?.();if(result)Object.values(result).forEach(t=>t.dispose?.());}
        };
        const output=kind==='modnet'?await matte(src,infer,report,cancel):await upscale(src,infer,report,cancel);
        report(100,'Inferência concluída · '+provider.toUpperCase());return output;
      }catch(e){error=e;if(cancel())throw e;report(0,'Falha em '+provider+'; '+(provider==='webgpu'?'tentando CPU…':e.message));await sleep();}
      finally{try{await session?.release();}catch{}}
    }
    throw new Error('Inferência ONNX não concluída: '+(error?.message||'erro desconhecido'));
  }
  // MODNet original: RGB, NCHW, normalization (pixel-127.5)/127.5.
  async function matte(src,infer,report,cancel){
    const n=512,tmp=make(n,n),tc=tmp.getContext('2d',{willReadFrequently:true});
    // Fit with gray letterbox rather than distorting the portrait.
    const k=Math.min(n/src.width,n/src.height),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k)),x=Math.floor((n-w)/2),y=Math.floor((n-h)/2);
    tc.fillStyle='#808080';tc.fillRect(0,0,n,n);tc.drawImage(src,x,y,w,h);
    const pixels=tc.getImageData(0,0,n,n).data,data=new Float32Array(n*n*3);
    for(let i=0;i<n*n;i++)for(let c=0;c<3;c++)data[c*n*n+i]=pixels[i*4+c]/127.5-1;
    report(20,'MODNet · calculando máscara de retrato…');await sleep();
    const result=await infer(data,[1,3,n,n]);if(cancel())throw new Error('Operação cancelada.');
    if(result.dims.length!==4||result.dims[0]!==1||result.dims[1]!==1||result.dims[2]!==n||result.dims[3]!==n)throw new Error('MODNet incompatível: saída esperada [1,1,512,512].');
    const mask=make(n,n),mc=mask.getContext('2d'),im=mc.createImageData(n,n);
    for(let i=0;i<n*n;i++){im.data[4*i]=255;im.data[4*i+1]=255;im.data[4*i+2]=255;im.data[4*i+3]=Math.round(255*clamp(result.data[i],0,1));}mc.putImageData(im,0,0);
    const out=make(src.width,src.height),oc=out.getContext('2d');oc.drawImage(src,0,0);oc.globalCompositeOperation='destination-in';oc.drawImage(mask,x,y,w,h,0,0,out.width,out.height);oc.globalCompositeOperation='source-over';return out;
  }
  // Model Zoo 3x sub-pixel CNN: luminance channel, tiles with overlap.
  // Color is reconstructed by applying the predicted luma delta to interpolated RGB.
  async function upscale(src,infer,report,cancel){
    const tile=224,pad=8,step=tile-2*pad,scale=3;
    const out=make(src.width*scale,src.height*scale),oc=out.getContext('2d');
    oc.imageSmoothingQuality='high';
    const patch=make(tile,tile),pc=patch.getContext('2d',{willReadFrequently:true});
    const hi=make(tile*scale,tile*scale),hc=hi.getContext('2d',{willReadFrequently:true});hc.imageSmoothingQuality='high';
    let done=0,total=Math.ceil(src.width/step)*Math.ceil(src.height/step);
    for(let y=0;y<src.height;y+=step)for(let x=0;x<src.width;x+=step){
      if(cancel())throw new Error('Operação cancelada.');
      const sx=x-pad,sy=y-pad,cx=Math.max(0,sx),cy=Math.max(0,sy),ex=Math.min(src.width,sx+tile),ey=Math.min(src.height,sy+tile);
      pc.clearRect(0,0,tile,tile);pc.drawImage(src,cx,cy,ex-cx,ey-cy,cx-sx,cy-sy,ex-cx,ey-cy);
      // Extend border pixels into missing areas.
      const l=cx-sx,t=cy-sy,r=ex-sx,b=ey-sy;
      if(l>0)pc.drawImage(patch,l,t,1,b-t,0,t,l,b-t);
      if(r<tile)pc.drawImage(patch,r-1,t,1,b-t,r,t,tile-r,b-t);
      if(t>0)pc.drawImage(patch,0,t,tile,1,0,0,tile,t);
      if(b<tile)pc.drawImage(patch,0,b-1,tile,1,0,b,tile,tile-b);
      const pix=pc.getImageData(0,0,tile,tile).data,lum=new Float32Array(tile*tile);
      for(let i=0;i<lum.length;i++)lum[i]=(.299*pix[i*4]+.587*pix[i*4+1]+.114*pix[i*4+2])/255;
      const result=await infer(lum,[1,1,tile,tile]),n=tile*scale;
      if(result.dims.join(',')!=='1,1,672,672')throw new Error('Modelo de super-resolução incompatível: saída esperada [1,1,672,672].');
      hc.clearRect(0,0,n,n);hc.drawImage(patch,0,0,n,n);const im=hc.getImageData(0,0,n,n);
      for(let i=0;i<n*n;i++){const p=i*4,old=.299*im.data[p]+.587*im.data[p+1]+.114*im.data[p+2],delta=clamp(result.data[i],0,1)*255-old;
        for(let c=0;c<3;c++)im.data[p+c]=clamp(im.data[p+c]+delta,0,255);}
      hc.putImageData(im,0,0);const w=Math.min(step,src.width-x)*scale,h=Math.min(step,src.height-y)*scale;
      oc.drawImage(hi,pad*scale,pad*scale,w,h,x*scale,y*scale,w,h);
      report(5+95*(++done/total),'Super-resolução · bloco '+done+' de '+total);await sleep();
    }
    return out;
  }
  return {select,diagnose,run};
})();
