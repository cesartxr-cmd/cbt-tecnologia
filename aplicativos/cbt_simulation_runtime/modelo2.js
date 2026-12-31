window.CBTFactory2 = function(){'use strict';const mods={
"model":function(module,exports,require){
'use strict';
// Motor CC de fluxo constante; bateria ideal e abertura ideal do circuito.
const defaults = {voltage:24, R:1.2, L:0.02, K:0.12, J:0.02, B:0.002, load:0.3, limit:30};
let p = {...defaults};
let s = {current:0, omega:0, closed:false, running:true, fault:0, time_s:0};
function state() {
    return {...p, ...s, rpm:s.omega*60/(2*Math.PI), torque:p.K*s.current,
        emf:p.K*s.omega, power:s.closed?p.voltage*s.current:0,
        motorVoltage:s.closed?p.voltage:p.K*s.omega, DJ_01:Number(s.closed)};
}
// Euler com passo fixo de 0,5 ms; parâmetros limitados para estabilidade.
function step(dt=0.0005) {
    if (!s.running) return;
    if (s.closed) {
        s.current += dt*(p.voltage-p.R*s.current-p.K*s.omega)/p.L;
        if (Math.abs(s.current)>p.limit) {s.closed=false; s.fault=1; s.current=0;}
    } else s.current=0;
    const acceleration=(p.K*s.current-p.B*s.omega-p.load)/p.J;
    s.omega=Math.max(0,s.omega+dt*acceleration);
    s.time_s+=dt;
}
// Validação centralizada de comandos e parâmetros.
function control(key, raw) {
    if (key==='start') s.running=true;
    else if (key==='pause') s.running=false;
    else if (key==='reset') {s={current:0,omega:0,closed:false,running:true,fault:0,time_s:0};}
    else if (key==='closed'||key==='DJ_01') {
        if (!['0','1'].includes(raw)|| (raw==='1'&&s.fault)) throw Error('Comando recusado');
        s.closed=raw==='1'; if (!s.closed) s.current=0;
    } else {
        const ranges={voltage:[0,48],R:[0.5,10],L:[0.01,0.2],K:[0.05,0.5],J:[0.005,0.2],B:[0.001,0.1],load:[0,5],limit:[1,100]};
        const v=Number(raw), r=ranges[key];
        if (!r||raw===''||!Number.isFinite(v)||v<r[0]||v>r[1]) throw Error('Parâmetro inválido');
        p[key]=v;
    }
    return state();
}
module.exports={state,step,control};

},
"runtime":function(module,exports,require){
'use strict';
// Relógio externo; o modelo elétrico/mecânico conserva o passo de Euler.
const model = require('./model');
const dt = 0.0005;
let mode = 'local', speed = 2, accumulator = 0;

function state() {
    return {...model.state(), mode, speed};
}
function tick(elapsed = .02) {
    if (!model.state().running) return;
    accumulator += Math.max(0, elapsed) * speed;
    while (accumulator + 1e-12 >= dt) {
        model.step(dt);
        accumulator -= dt;
    }
}
function control(cmd, remote) {
    const [key, value = ''] = cmd.split('/');
    if (key === 'mode' && ['local','remote'].includes(value)) {
        mode = value;
        return state();
    }
    if ((remote ? 'remote' : 'local') !== mode) {
        const e = Error('Origem bloqueada pelo modo Local/Remoto');
        e.status = 403;
        throw e;
    }
    if (key === 'speed') {
        const factor = Number(value);
        if (!value || !Number.isFinite(factor) || factor < .25 || factor > 10) {
            throw Error('Velocidade inválida');
        }
        speed = factor;
    } else {
        model.control(key, value);
        if (key === 'reset') accumulator = 0;
    }
    return state();
}
module.exports = {state, tick, control};

}
};const cache={};function req(id){id=id.replace(/^\.\//,'').replace(/\.js$/,'');if(!mods[id])throw Error('Módulo '+id);if(!cache[id]){let m=cache[id]={exports:{}};mods[id](m,m.exports,req);}return cache[id].exports;}
const runtime=req('runtime');const identity="cbt_simulation_runtime/SIM_02";const signals=[
  {
    "name": "voltage",
    "access": "RW",
    "type": "number",
    "unit": "V",
    "description": "Tensão da bateria"
  },
  {
    "name": "R",
    "access": "RW",
    "type": "number",
    "unit": "Ω",
    "description": "Resistência"
  },
  {
    "name": "L",
    "access": "RW",
    "type": "number",
    "unit": "H",
    "description": "Indutância"
  },
  {
    "name": "K",
    "access": "RW",
    "type": "number",
    "unit": "",
    "description": "Constante eletromecânica"
  },
  {
    "name": "J",
    "access": "RW",
    "type": "number",
    "unit": "kg·m²",
    "description": "Inércia"
  },
  {
    "name": "B",
    "access": "RW",
    "type": "number",
    "unit": "",
    "description": "Atrito"
  },
  {
    "name": "load",
    "access": "RW",
    "type": "number",
    "unit": "N·m",
    "description": "Carga"
  },
  {
    "name": "limit",
    "access": "RW",
    "type": "number",
    "unit": "A",
    "description": "Limite de corrente"
  },
  {
    "name": "current",
    "access": "R",
    "type": "number",
    "unit": "A",
    "description": "Corrente"
  },
  {
    "name": "rpm",
    "access": "R",
    "type": "number",
    "unit": "rpm",
    "description": "Rotação"
  },
  {
    "name": "torque",
    "access": "R",
    "type": "number",
    "unit": "N·m",
    "description": "Torque"
  },
  {
    "name": "emf",
    "access": "R",
    "type": "number",
    "unit": "V",
    "description": "FCEM"
  },
  {
    "name": "power",
    "access": "R",
    "type": "number",
    "unit": "W",
    "description": "Potência"
  },
  {
    "name": "motorVoltage",
    "access": "R",
    "type": "number",
    "unit": "V",
    "description": "Tensão do motor"
  },
  {
    "name": "DJ_01",
    "access": "RW",
    "type": "number",
    "unit": "",
    "description": "Disjuntor"
  },
  {
    "name": "fault",
    "access": "R",
    "type": "number",
    "unit": "",
    "description": "Falha"
  },
  {
    "name": "time_s",
    "access": "R",
    "type": "number",
    "unit": "s",
    "description": "Tempo"
  }
];
return {runtime,identity,signals};
};