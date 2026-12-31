'use strict';
// Relógio monotônico externo, passo físico e histórico independentes da IHM.
window.CBTProfileRuntime = function createRuntime(model) {
    const bc = model.profile === 'bc';
    let dt = model.timeStep, speed = model.defaultSpeed, time = 0, acc = 0, next = .1;
    let mode = 'local', running = true, autoStart = false, error = '', samples = [];
    const sample = () => ({ ...model.state(), time_s: time });
    function state() {
        const s = {...sample(), running, simulation:running, mode, speed, dt, runtime_error:error};
        if (bc) {
            s.breakers = {}; s.energized = {}; s.cpi = {};
            for (const [k,v] of Object.entries(s)) {
                if (/^DJ_\d{2}$/.test(k)) s.breakers[k.replace('_','-')] = !!v;
                if (k.startsWith('en_')) s.energized[k.slice(3)] = !!v;
            }
            for (const k of ['CPI1','CPI2']) {
                const n=k.slice(-1);
                s.cpi[k] = {riso_kohm:s[k],status:s['cpi'+n+'_fault']?'FALHA':s['cpi'+n+'_alarm']?'ALARME':'NORMAL'};
            }
        }
        return s;
    }
    samples = [sample()];
    function tick(elapsed=.02) {
        if (!running) return;
        try {
            acc += Math.max(0,Math.min(.25,elapsed))*speed;
            while (acc+1e-12>=dt) {
                model.step(dt); time+=dt; acc-=dt;
                if(time+1e-12>=next) {
                    samples.push(sample());
                    if(samples.length>2400)samples.shift();
                    next+=.1;
                }
            }
        } catch(e) { running=false;autoStart=false;error=e.message;console.error('Modelo:',error); }
    }
    function control(cmd,remote=false) {
        const [key,value='',...rest]=cmd.split('/');
        if (key==='mode'&&['local','remote'].includes(value)) {mode=value;return state();}
        if ((remote?'remote':'local')!==mode) {const e=Error('Origem bloqueada pelo modo Local/Remoto');e.status=403;throw e;}
        if (key==='start') {if(error)throw Error(error);running=true;autoStart=false;}
        else if (key==='pause'||key==='stop') {running=false;autoStart=false;}
        else if (key==='reset') {model.reset();time=acc=0;next=.1;samples=[sample()];running=false;autoStart=true;error='';}
        else if (bc&&key==='cpi_reset') {model.set('CPI1',900);model.set('CPI2',900);}
        else if(bc&&key==='method'&&['euler','rk4'].includes(value)) { /* compatibilidade histórica */ }
        else {
            const x=Number(value);
            if(error)throw Error(error);
            if(!value.trim()||rest.length||!Number.isFinite(x))throw Error('Valor inválido');
            if(key==='speed') {if(x<.25||x>10)throw Error('Velocidade inválida');speed=x;}
            else if(key==='dt'&&bc) {if(x<.0001||x>.002)throw Error('Passo inválido');dt=x;}
            else {model.set(key,x);if(autoStart){running=true;autoStart=false;}}
        }
        return state();
    }
    function legacy(cmd) {
        const map={simulation_start:'start',simulation_stop:'reset',engine_start:'engine/1',engine_stop:'engine/0',dg2_start:'dg2_engine/1',dg2_stop:'dg2_engine/0',dge_start:'dge_engine/1',dge_stop:'dge_engine/0',local:'mode/local',remote:'mode/remote',cpi_reset:'cpi_reset'};
        if(Object.hasOwn(map,cmd))return map[cmd];
        let m=/^DJ-(\d{2})_(open|close)$/.exec(cmd);
        if(m)return 'DJ_'+m[1]+'/'+ +(m[2]==='close');
        m=/^cpi_set_(CPI[12])_([0-9.]+)$/.exec(cmd);
        return m?m[1]+'/'+m[2]:'invalid';
    }
    return {profile:model.profile,state,tick,control,legacy,sample,history:()=>samples.slice(),dt:.02};
};
