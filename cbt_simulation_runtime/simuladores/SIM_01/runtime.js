'use strict';
// Núcleo de execução independente de transporte e relógio externo.
const Model = require('./model');
const model = new Model();
let running=false, mode='local', time=0, dt=.001, speed=5, acc=0, next=.1;
const sample=()=>({...model.signals(),time_s:time});
let history=[sample()];
function state() {
    const s={...sample(),simulation:running,mode,speed,breakers:{},energized:{},cpi:{}};
    for(const [k,v] of Object.entries(s)) {
        if(k.startsWith('DJ_')) s.breakers[k.replace('_','-')]=!!v;
        if(k.startsWith('en_')) s.energized[k.slice(3)]=!!v;
    }
    for(const k of ['CPI1','CPI2']) s.cpi[k]={riso_kohm:s[k],alarm_kohm:100,fault_kohm:50,status:s[k]<50?'FALHA':s[k]<100?'ALARME':'NORMAL'};
    return s;
}
// Relógio discreto e histórico limitado, iguais ao runtime de referência.
function tick(elapsed=.02){
    if(!running)return;
    acc+=Math.max(0,elapsed)*speed;
    while(acc>=dt){
        model.step(dt);time+=dt;acc-=dt;
        if(time>=next){history.push(sample());if(history.length>2400)history.shift();next+=.1;}
    }
}
function legacy(c){
    const map={simulation_start:'start',simulation_stop:'reset',engine_start:'engine/1',engine_stop:'engine/0',dg2_start:'dg2_engine/1',dg2_stop:'dg2_engine/0',dge_start:'dge_engine/1',dge_stop:'dge_engine/0',local:'mode/local',remote:'mode/remote',cpi_reset:'cpi_reset'};
    if(Object.hasOwn(map,c))return map[c];
    let m=/^DJ-(\d{2})_(open|close)$/.exec(c);if(m)return `DJ_${m[1]}/${+(m[2]==='close')}`;
    m=/^cpi_set_(CPI[12])_([0-9.]+)$/.exec(c);return m?`${m[1]}/${m[2]}`:'invalid';
}
function control(cmd,remote){
    if(['mode/local','mode/remote'].includes(cmd)){mode=cmd.slice(5);return;}
    if(remote!==(mode==='remote'))throw Error('origem bloqueada pelo modo Local/Remoto');
    if(cmd==='start')running=true;
    else if(cmd==='pause')running=false;
    else if(cmd==='reset'){running=false;model.reset();time=acc=0;next=.1;history=[sample()];}
    else if(cmd==='cpi_reset'){model.set('CPI1',900);model.set('CPI2',900);}
    else if(['method/euler','method/rk4'].includes(cmd))return;
    else {
        const [k,v,...rest]=cmd.split('/');const x=Number(v);
        if(!v||rest.length||!Number.isFinite(x))throw Error('valor invalido');
        if(k==='dt'&&x>=.0001&&x<=.002)dt=x;
        else if(k==='speed'&&x>=.25&&x<=10)speed=x;
        else {
            // A partida é uma operação única do runtime, tanto local como remota.
            // Só ativa o relógio depois da validação física e do intertravamento.
            if(!model.set(k,x))throw Error(model.interlock?'intertravamento: comando proibido':'sinal ou valor recusado');
            if(x===1&&['engine','dg2_engine','dge_engine'].includes(k))running=true;
        }
    }
}

module.exports={state,control,legacy,tick,history:()=>history,sample};
