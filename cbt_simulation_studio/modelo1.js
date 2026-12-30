window.CBTFactory1 = function(){'use strict';const mods={
"model":function(module,exports,require){
'use strict';
// GERADO PELO CBT SIMULATION STUDIO V6.0 R5. Edite pelo Projeto Visual.
const { createModel } = require('./engine');
const extension = require('./custom');
// Definição dos equipamentos, parâmetros e conexões.
const project = {
    "schema": "cbt.visual/1",
    "name": "SIM_01",
    "profile": "bc",
    "objects": [
        {
            "id": "DG2",
            "type": "bc_gen",
            "label": "DG2",
            "x": 280,
            "y": 100,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DG1",
            "type": "bc_gen",
            "label": "DG1",
            "x": 780,
            "y": 100,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DGE",
            "type": "bc_gen",
            "label": "DGE",
            "x": 1390,
            "y": 480,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DJ_12",
            "type": "bc_breaker",
            "label": "DJ-12",
            "x": 280,
            "y": 230,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DJ_01",
            "type": "bc_breaker",
            "label": "DJ-01",
            "x": 780,
            "y": 230,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DGMS2",
            "type": "bc_bus",
            "label": "DGMS2",
            "x": 280,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DGMS1",
            "type": "bc_bus",
            "label": "DGMS1",
            "x": 780,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "CPI2",
            "type": "bc_cpi",
            "label": "CPI2",
            "x": 150,
            "y": 260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "isolation": 900,
                "alarm": 100,
                "fault": 50
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "CPI1",
            "type": "bc_cpi",
            "label": "CPI1",
            "x": 910,
            "y": 260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "isolation": 850,
                "alarm": 100,
                "fault": 50
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_13",
            "type": "bc_breaker",
            "label": "DJ-13",
            "x": 110,
            "y": 480,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DCMS_E4",
            "type": "bc_load",
            "label": "DCMS E4",
            "x": 110,
            "y": 610,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "DJ_14",
            "type": "bc_breaker",
            "label": "DJ-14",
            "x": 410,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "TIE",
            "type": "bc_bus",
            "label": "Interligação",
            "x": 530,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            }
        },
        {
            "id": "DJ_15",
            "type": "bc_breaker",
            "label": "DJ-15",
            "x": 650,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_02",
            "type": "bc_breaker",
            "label": "DJ-02",
            "x": 1010,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "RESERVA",
            "type": "bc_load",
            "label": "Reserva DJ-02",
            "x": 1140,
            "y": 360,
            "rotation": 270,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "reserve_output"
        },
        {
            "id": "DJ_03",
            "type": "bc_breaker",
            "label": "DJ-03",
            "x": 780,
            "y": 470,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_04",
            "type": "bc_breaker",
            "label": "DJ-04",
            "x": 780,
            "y": 650,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS_E3",
            "type": "bc_bus",
            "label": "DCMS E3 · 24 VCC",
            "x": 780,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "QE200",
            "type": "bc_load",
            "label": "QE200 / DCSS E3",
            "x": 1120,
            "y": 480,
            "rotation": 180,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "external_interface"
        },
        {
            "id": "DJ_05",
            "type": "bc_breaker",
            "label": "DJ-05",
            "x": 1120,
            "y": 650,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DJ_08",
            "type": "bc_breaker",
            "label": "DJ-08",
            "x": 1390,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_A",
            "type": "bc_bus",
            "label": "",
            "x": 330,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_B",
            "type": "bc_bus",
            "label": "",
            "x": 570,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_C",
            "type": "bc_bus",
            "label": "",
            "x": 1000,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_D",
            "type": "bc_bus",
            "label": "",
            "x": 1210,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "DJ_07",
            "type": "bc_breaker",
            "label": "DJ-07",
            "x": 330,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS_NE3",
            "type": "bc_bus",
            "label": "DCMS NE3",
            "x": 330,
            "y": 1010,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS NE3"
        },
        {
            "id": "DJ_11",
            "type": "bc_breaker",
            "label": "DJ-11",
            "x": 330,
            "y": 1120,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS NE3"
        },
        {
            "id": "DCSS_NE3",
            "type": "bc_load",
            "label": "DCSS NE3",
            "x": 330,
            "y": 1260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "DJ_09",
            "type": "bc_breaker",
            "label": "DJ-09",
            "x": 570,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCAC1",
            "type": "bc_load",
            "label": "DC/AC 1",
            "x": 570,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 20
            },
            "visualKind": "converter_dcac"
        },
        {
            "id": "DJ_10",
            "type": "bc_breaker",
            "label": "DJ-10",
            "x": 1000,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCAC2",
            "type": "bc_load",
            "label": "DC/AC 2",
            "x": 1000,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 20
            },
            "visualKind": "converter_dcac"
        },
        {
            "id": "DJ_06",
            "type": "bc_breaker",
            "label": "DJ-06",
            "x": 1210,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS1",
            "type": "bc_load",
            "label": "DCMS1",
            "x": 1210,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "TITLE",
            "type": "text",
            "label": "SIM 01 — BC | distribuição DC",
            "x": 780,
            "y": 25,
            "rotation": 0,
            "scale": 1.3,
            "params": {}
        }
    ],
    "connections": [
        {
            "id": "C_1",
            "from": {
                "id": "DG2",
                "port": "out"
            },
            "to": {
                "id": "DJ_12",
                "port": "a"
            }
        },
        {
            "id": "C_2",
            "from": {
                "id": "DJ_12",
                "port": "b"
            },
            "to": {
                "id": "DGMS2",
                "port": "top"
            }
        },
        {
            "id": "C_3",
            "from": {
                "id": "DG1",
                "port": "out"
            },
            "to": {
                "id": "DJ_01",
                "port": "a"
            }
        },
        {
            "id": "C_4",
            "from": {
                "id": "DJ_01",
                "port": "b"
            },
            "to": {
                "id": "DGMS1",
                "port": "top"
            }
        },
        {
            "id": "C_5",
            "from": {
                "id": "DGMS2",
                "port": "a"
            },
            "to": {
                "id": "CPI2",
                "port": "inlet"
            }
        },
        {
            "id": "C_6",
            "from": {
                "id": "DGMS1",
                "port": "b"
            },
            "to": {
                "id": "CPI1",
                "port": "inlet"
            }
        },
        {
            "id": "C_7",
            "from": {
                "id": "DGMS2",
                "port": "a"
            },
            "to": {
                "id": "DJ_13",
                "port": "a"
            }
        },
        {
            "id": "C_8",
            "from": {
                "id": "DJ_13",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E4",
                "port": "inlet"
            }
        },
        {
            "id": "C_9",
            "from": {
                "id": "DGMS2",
                "port": "b"
            },
            "to": {
                "id": "DJ_14",
                "port": "a"
            }
        },
        {
            "id": "C_10",
            "from": {
                "id": "DJ_14",
                "port": "b"
            },
            "to": {
                "id": "TIE",
                "port": "a"
            }
        },
        {
            "id": "C_11",
            "from": {
                "id": "TIE",
                "port": "b"
            },
            "to": {
                "id": "DJ_15",
                "port": "a"
            }
        },
        {
            "id": "C_12",
            "from": {
                "id": "DJ_15",
                "port": "b"
            },
            "to": {
                "id": "DGMS1",
                "port": "a"
            }
        },
        {
            "id": "C_13",
            "from": {
                "id": "DGMS1",
                "port": "b"
            },
            "to": {
                "id": "DJ_02",
                "port": "a"
            }
        },
        {
            "id": "C_14",
            "from": {
                "id": "DJ_02",
                "port": "b"
            },
            "to": {
                "id": "RESERVA",
                "port": "inlet"
            }
        },
        {
            "id": "C_15",
            "from": {
                "id": "DGMS1",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_03",
                "port": "a"
            }
        },
        {
            "id": "C_16",
            "from": {
                "id": "DJ_03",
                "port": "b"
            },
            "to": {
                "id": "DJ_04",
                "port": "a"
            }
        },
        {
            "id": "C_17",
            "from": {
                "id": "DJ_04",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "top"
            }
        },
        {
            "id": "C_18",
            "from": {
                "id": "QE200",
                "port": "inlet"
            },
            "to": {
                "id": "DJ_05",
                "port": "a"
            }
        },
        {
            "id": "C_19",
            "from": {
                "id": "DJ_05",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "b"
            }
        },
        {
            "id": "C_20",
            "from": {
                "id": "DGE",
                "port": "out"
            },
            "to": {
                "id": "DJ_08",
                "port": "b"
            }
        },
        {
            "id": "C_21",
            "from": {
                "id": "DJ_08",
                "port": "a"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "b"
            }
        },
        {
            "id": "C_22",
            "from": {
                "id": "RAMAL_A",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_B",
                "port": "a"
            }
        },
        {
            "id": "C_23",
            "from": {
                "id": "RAMAL_B",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "a"
            }
        },
        {
            "id": "C_24",
            "from": {
                "id": "DCMS_E3",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_C",
                "port": "a"
            }
        },
        {
            "id": "C_25",
            "from": {
                "id": "RAMAL_C",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_D",
                "port": "a"
            }
        },
        {
            "id": "C_26",
            "from": {
                "id": "RAMAL_A",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_07",
                "port": "a"
            }
        },
        {
            "id": "C_27",
            "from": {
                "id": "DJ_07",
                "port": "b"
            },
            "to": {
                "id": "DCMS_NE3",
                "port": "top"
            }
        },
        {
            "id": "C_28",
            "from": {
                "id": "DCMS_NE3",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_11",
                "port": "a"
            }
        },
        {
            "id": "C_29",
            "from": {
                "id": "DJ_11",
                "port": "b"
            },
            "to": {
                "id": "DCSS_NE3",
                "port": "inlet"
            }
        },
        {
            "id": "C_30",
            "from": {
                "id": "RAMAL_B",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_09",
                "port": "a"
            }
        },
        {
            "id": "C_31",
            "from": {
                "id": "DJ_09",
                "port": "b"
            },
            "to": {
                "id": "DCAC1",
                "port": "inlet"
            }
        },
        {
            "id": "C_32",
            "from": {
                "id": "RAMAL_C",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_10",
                "port": "a"
            }
        },
        {
            "id": "C_33",
            "from": {
                "id": "DJ_10",
                "port": "b"
            },
            "to": {
                "id": "DCAC2",
                "port": "inlet"
            }
        },
        {
            "id": "C_34",
            "from": {
                "id": "RAMAL_D",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_06",
                "port": "a"
            }
        },
        {
            "id": "C_35",
            "from": {
                "id": "DJ_06",
                "port": "b"
            },
            "to": {
                "id": "DCMS1",
                "port": "inlet"
            }
        }
    ],
    "boards": [
        {
            "name": "DGMS2 · D202",
            "x": 50,
            "y": 155,
            "width": 420,
            "height": 412
        },
        {
            "name": "DGMS1 · D200",
            "x": 590,
            "y": 155,
            "width": 480,
            "height": 402
        },
        {
            "name": "DCMS E3",
            "x": 270,
            "y": 575,
            "width": 1180,
            "height": 342
        },
        {
            "name": "DCMS NE3",
            "x": 270,
            "y": 935,
            "width": 177,
            "height": 272
        }
    ]
};

module.exports = function () {
    return createModel(project, extension);
};

},
"runtime":function(module,exports,require){
'use strict';
// Relógio monotônico externo, passo físico e histórico independentes da IHM.
module.exports = function createRuntime(model) {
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

},
"engine":function(module,exports,require){
/* Núcleo multifísico V6.0. O editor e o simulador publicado usam este mesmo código.
 * Modelos de treinamento: rede CC nodal linear, motor com inércia e circuito
 * hidráulico de recirculação em regime quase-estático. Não é um solver CA geral.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./library'),require('./profiles'));
    else root.CBTEngine = factory(root.CBTLibrary,root.CBTProfiles);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (lib, profiles) {
    'use strict';
    const { types, signalName: sig } = lib;
    const RPM = 60 / (2 * Math.PI);
    const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
    function solve(a, b) {
        // Eliminação gaussiana com pivoteamento parcial.
        const n = b.length;
        for (let i = 0; i < n; i++) {
            let k = i;
            for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[k][i])) k = j;
            [a[i], a[k]] = [a[k], a[i]];
            [b[i], b[k]] = [b[k], b[i]];
            if (Math.abs(a[i][i]) < 1e-15) throw Error('Rede elétrica singular');
            for (let j = i + 1; j < n; j++) {
                const f = a[j][i] / a[i][i];
                if (!f) continue;
                for (let m = i + 1; m < n; m++) a[j][m] -= f * a[i][m];
                b[j] -= f * b[i];
                a[j][i] = 0;
            }
        }
        const x = Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
            let q = b[i];
            for (let j = i + 1; j < n; j++) q -= a[i][j] * x[j];
            x[i] = q / a[i][i];
        }
        return x;
    }

    function createModel(project, extension = null) {
        if(project.profile)return profiles.createModel(project,extension);
        lib.validate(project);
        const objects = project.objects;
        const map = new Map(objects.map(o => [o.id, o]));
        const catalog = lib.catalog(project);
        const values = {};
        const omega = {};
        const get = (o, key) => values[sig(o.id, key)];
        const put = (o, key, v) => { values[sig(o.id, key)] = Math.abs(v) < 1e-8 ? 0 : v; };

        // União dos terminais ligados por fios ideais e barramentos.
        const parent = new Map();
        const key = (id, port) => id + ':' + port;
        const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
        const union = (a, b) => parent.set(find(a), find(b));
        for (const o of objects) {
            for (const [port, d] of Object.entries(types[o.type].ports)) {
                if (d.domain === 'dc') { const k = key(o.id, port); parent.set(k, k); }
            }
            if (o.type === 'bus') for (const p of ['b', 'top', 'bottom']) union(key(o.id, 'a'), key(o.id, p));
        }
        for (const c of project.connections) {
            if (types[map.get(c.from.id).type].ports[c.from.port].domain === 'dc') union(key(c.from.id, c.from.port), key(c.to.id, c.to.port));
        }
        const roots = [...new Set([...parent.keys()].map(find))];
        const nodes = new Map(roots.map((r, i) => [r, i]));
        const node = (o, p) => nodes.get(find(key(o.id, p)));
        const electric = objects.filter(o => ['battery','generator','breaker','lamp','resistor','motor'].includes(o.type));
        const motors = objects.filter(o => o.type === 'motor');
        const pumps = objects.filter(o => o.type === 'pump');
        const fluids = objects.filter(o => ['pump','tank','pipe','valve'].includes(o.type));
        const shaft = new Map(project.connections.filter(c => c.from.port === 'shaft').map(c => [c.to.id, map.get(c.from.id)]));
        const fluidNext = new Map(project.connections.filter(c => c.from.port === 'outlet').map(c => [c.from.id, c.to.id]));
        const loops = new Map();
        const diagnostics = lib.warnings(project);

        // Um circuito suportado é um único laço dirigido com uma bomba e um tanque.
        for (const pump of pumps) {
            let id = fluidNext.get(pump.id);
            const chain = [], seen = new Set([pump.id]);
            while (id && !seen.has(id)) {
                seen.add(id);
                chain.push(map.get(id));
                id = fluidNext.get(id);
            }
            if (id === pump.id && chain.filter(o => o.type === 'tank').length === 1 && chain.every(o => ['tank','pipe','valve'].includes(o.type))) {
                loops.set(pump.id, chain);
            } else diagnostics.push(pump.id + ': circuito hidráulico incompleto ou não suportado (uma bomba e um tanque em laço).');
        }
        function electrical() {
            // Uma condutância de referência mínima por nó determina o potencial de
            // componentes flutuantes sem curto-circuitar a rede. Só V diferencial é usado.
            for (let protectionPass = 0; protectionPass <= electric.length; protectionPass++) {
                const n = roots.length;
                const matrix = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1e-9 : 0));
                const rhs = Array(n).fill(0);
                const branches = [];
                for (const o of electric) {
                    let resistance = Infinity, emf = 0;
                    const q = o.params;
                    if (['battery','generator'].includes(o.type) && get(o,'enabled')) { resistance = q.internal; emf = q.voltage; }
                    if (o.type === 'breaker' && get(o,'closed')) resistance = 0.005;
                    if (o.type === 'lamp') resistance = q.voltage ** 2 / q.power;
                    if (o.type === 'resistor') resistance = q.resistance;
                    if (o.type === 'motor') { resistance = q.resistance; emf = q.k * omega[o.id]; }
                    const a = node(o,'a'), b = node(o,'b'), g = 1 / resistance;
                    branches.push({ o, a, b, g, emf });
                    if (a === b || !g) continue;
                    matrix[a][a] += g; matrix[b][b] += g;
                    matrix[a][b] -= g; matrix[b][a] -= g;
                    rhs[a] += g * emf; rhs[b] -= g * emf;
                }
                const voltage = solve(matrix, rhs);
                let changed = false;
                for (const { o, a, b, g, emf } of branches) {
                    const v = voltage[a] - voltage[b], i = g * (v - emf);
                    if (o.type === 'breaker') {
                        put(o,'current',i);
                        if (get(o,'closed') && Math.abs(i) > o.params.trip) {
                            put(o,'closed',0); put(o,'tripped',1); changed = true;
                        }
                    } else {
                        put(o,'voltage',v);
                        put(o,'current',['battery','generator'].includes(o.type) ? -i : i);
                        if (['lamp','resistor'].includes(o.type)) put(o,'power',v*i);
                        if (o.type === 'motor') put(o,'torque',o.params.k*i);
                    }
                }
                if (!changed) return;
            }
        }
        function hydraulic() {
            for (const o of fluids) {
                put(o,'flow',0);
                if (Object.hasOwn(types[o.type].signals,'pressure')) put(o,'pressure',0);
            }
            for (const pump of pumps) {
                const motor = shaft.get(pump.id);
                const w = Math.max(0, motor ? omega[motor.id] : 0);
                const q = pump.params, head = q.head * (w * RPM / q.nominal) ** 2;
                put(pump,'rpm',w * RPM); put(pump,'load',0);
                const loop = loops.get(pump.id);
                if (!loop || w === 0) continue;
                const losses = loop.map(o => o.type === 'pipe' ? o.params.loss :
                    o.type === 'valve' ? (get(o,'opening') ? o.params.loss / (get(o,'opening') / 100) ** 2 : Infinity) : 0);
                const resistance = losses.reduce((a,b) => a+b,0);
                const flow = Math.sqrt(head / (q.curve + resistance));
                const pressure = Math.max(0, head - q.curve * flow ** 2);
                put(pump,'flow',flow); put(pump,'pressure',pressure);
                // kPa × L/s = W. Torque da carga hidráulica é realimentado ao eixo.
                put(pump,'load',pressure * flow / q.efficiency / Math.max(w,0.01));
                loop.forEach((o,i) => {
                    put(o,'flow',flow);
                    if (['pipe','valve'].includes(o.type)) put(o,'pressure',Number.isFinite(losses[i]) ? losses[i]*flow**2 : pressure);
                });
            }
        }
        function meters() {
            for (const c of project.connections) {
                if (c.to.port !== 'input' || c.from.port !== 'measure') continue;
                const source = map.get(c.from.id), meter = map.get(c.to.id);
                put(meter,'value',get(source,types[source.type].measure));
            }
        }
        function reset() {
            for (const o of objects) {
                for (const [k, d] of Object.entries(types[o.type].signals)) put(o,k,d.initial);
                if (o.type === 'motor') omega[o.id] = 0;
                for (const k of ['enabled','closed','opening']) if (Object.hasOwn(o.params,k)) put(o,k,o.params[k]);
            }
            electrical(); hydraulic(); meters();
        }
        function step(dt) {
            if (!Number.isFinite(dt) || dt <= 0 || dt > 1) throw Error('Passo inválido');
            // Subpassos para limitar o erro da integração mecânica explícita.
            const count = motors.length ? Math.ceil(dt / 0.005) : 1, h = dt / count;
            for (let j = 0; j < count; j++) {
                electrical(); hydraulic();
                for (const motor of motors) {
                    const q = motor.params, w = omega[motor.id];
                    const load = q.load + pumps.filter(p => shaft.get(p.id) === motor).reduce((a,p) => a+get(p,'load'),0);
                    const drive = get(motor,'torque');
                    // O protótipo representa operação unidirecional: carga e atrito
                    // resistem ao movimento; inversão de polaridade não inverte rotação.
                    omega[motor.id] = Math.max(0, w + h * (drive - q.friction*w - load) / q.inertia);
                    put(motor,'rpm',omega[motor.id]*RPM); put(motor,'load',load);
                }
            }
            electrical(); hydraulic(); meters();
            if (typeof extension === 'function') extension({ dt, project, state: { ...values } });
            if (Object.values(values).some(v => !Number.isFinite(v))) throw Error('Estado numérico inválido');
        }
        function set(name, value) {
            const signal = catalog.find(s => s.name === name && s.access === 'RW');
            if (!signal || !Number.isFinite(value)) throw Error('Sinal ou valor inválido');
            const o = objects.find(o => Object.keys(types[o.type].signals).some(k => sig(o.id,k) === name));
            if (name.endsWith('_opening')) {
                if (value < 0 || value > 100) throw Error('Abertura deve estar entre 0 e 100%');
            } else if (![0,1].includes(value)) throw Error('Comando deve ser 0 ou 1');
            values[name] = value;
            if (o.type === 'breaker' && name.endsWith('_closed')) put(o,'tripped',0);
            electrical(); hydraulic(); meters();
        }
        reset();
        return { step, reset, set, state: () => ({ ...values }), diagnostics: () => [...diagnostics] };
    }
    return { createModel };
});

},
"library":function(module,exports,require){
/* Biblioteca declarativa: parâmetros, portas físicas e sinais de cada componente.
 * Adicione novos tipos aqui e implemente sua física em engine.js.
 * Posições de portas são relativas ao centro do símbolo (unidades do desenho).
 */
(function (root, factory) {
    const value = factory();
    if (typeof module === 'object' && module.exports) module.exports = value;
    else root.CBTLibrary = value;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const p = (label, unit, value, min, max, step = 1) => ({ label, unit, value, min, max, step });
    const s = (label, unit = '', access = 'R', initial = 0) => ({ label, unit, access, initial });
    const port = (label, domain, x, y, direction = 'both') => ({ label, domain, x, y, direction });
    const dc = {
        a: port('Terminal A / positivo', 'dc', -40, 0),
        b: port('Terminal B / negativo', 'dc', 40, 0)
    };
    const out = port('Saída de medição', 'signal', 0, 32, 'out');
    const sourceParams = {
        voltage: p('Tensão em vazio', 'V', 24, 0.1, 120, 0.1),
        internal: p('Resistência interna', 'Ω', 0.1, 0.02, 10, 0.01),
        enabled: p('Ligado inicialmente (0/1)', '', 1, 0, 1)
    };
    const sourceSignals = {
        enabled: s('Ligado', '', 'RW', 1), voltage: s('Tensão terminal', 'V'),
        current: s('Corrente fornecida', 'A')
    };
    // Componentes especializados: o BC conserva o grafo booleano original;
    // motor CC com indutância conserva o circuito de armadura original.
    const bc = (label,x,y) => port(label,'bc',x,y);
    const arm = (label,x,y) => port(label,'armature',x,y);
    const terminals = { a: arm('Positivo / terminal A',-40,0), b: arm('Negativo / terminal B',40,0) };
    const bcBusPorts = {a:bc('Esquerda',-40,0),b:bc('Direita',40,0),top:bc('Superior',0,-20),bottom:bc('Inferior',0,20)};
    const types = {
        bc_gen: { name:'Grupo diesel-gerador',group:'BC — fontes',prefix:'DG',profile:'bc',ports:{out:bc('Alimentação',0,40)},
            params:{nominal:p('Rotação nominal','rpm',1800,1,5000,1),ready:p('Rotação de entrada em serviço','rpm',1750,1,5000,1),response:p('Coeficiente de resposta em 0,5 s','',0.77,0.01,0.99,0.01),engine:p('Partida inicial (0/1)','',0,0,1)},
            signals:{engine:s('Comando de partida','','RW'),rpm:s('Rotação','rpm'),energized:s('Em serviço')},
            description:'Gerador equivalente com resposta de primeira ordem. Entra em serviço ao atingir o limiar de rotação.'},
        bc_bus: {name:'Barramento BC',group:'BC — distribuição',prefix:'BUS',profile:'bc',ports:bcBusPorts,
            params:{voltage:p('Tensão nominal','V',24,0,120,1)},signals:{energized:s('Energizado'),voltage:s('Tensão','V')},
            description:'Equipotencial lógico. Une todos os terminais e propaga a presença de energia.'},
        bc_breaker:{name:'Disjuntor BC',group:'BC — distribuição',prefix:'DJ',profile:'bc',ports:{a:bc('Terminal A',-40,0),b:bc('Terminal B',40,0)},
            params:{closed:p('Fechado inicialmente (0/1)','',0,0,1)},signals:{closed:s('Fechado','','RW'),energized:s('Energizado'),side_a:s('Terminal A energizado'),side_b:s('Terminal B energizado')},
            description:'Contato lógico com intertravamento de paralelismo entre grupos geradores.'},
        bc_load:{name:'Quadro / conversor / interface BC',group:'BC — cargas',prefix:'Q',profile:'bc',ports:{inlet:bc('Alimentação',0,-40)},
            params:{power:p('Potência ilustrativa','kW',0,0,500,1)},signals:{energized:s('Energizado'),power:s('Potência','kW')},
            description:'Carga ou interface de distribuição. Potência constante ilustrativa quando energizada.'},
        bc_cpi:{name:'CPI — isolamento',group:'BC — instrumentação',prefix:'CPI',profile:'bc',ports:{inlet:bc('Barramento monitorado',0,-32)},
            params:{isolation:p('Isolamento inicial','kΩ',900,0,100000,1),alarm:p('Limiar de alarme','kΩ',100,0,100000,1),fault:p('Limiar de falha','kΩ',50,0,100000,1)},
            signals:{isolation:s('Resistência de isolamento','kΩ','RW',900),alarm:s('Alarme'),fault:s('Falha')},
            description:'Monitor de isolamento com limiares configuráveis. Preserva a lógica CPI do BC.'},
        mc_source:{name:'Bateria ideal',group:'Motor CC — alimentação',prefix:'BAT',profile:'motorcc',ports:terminals,
            params:{voltage:p('Tensão','V',24,0,48,0.1)},signals:{voltage:s('Tensão','V','RW'),current:s('Corrente','A')},
            description:'Fonte ideal do modelo original do SIM 02.'},
        mc_breaker:{name:'Disjuntor de proteção',group:'Motor CC — alimentação',prefix:'DJ',profile:'motorcc',ports:terminals,
            params:{closed:p('Fechado inicialmente (0/1)','',0,0,1),limit:p('Corrente de disparo','A',30,1,100,1)},
            signals:{closed:s('Fechado','','RW'),tripped:s('Disparado'),current:s('Corrente','A'),limit:s('Limite','A','RW')},
            description:'Abertura ideal, dispara e retém a falha até reset.'},
        mc_bus:{name:'Junção CC',group:'Motor CC — alimentação',prefix:'BUS',profile:'motorcc',ports:{...terminals,top:arm('Superior',0,-20),bottom:arm('Inferior',0,20)},
            params:{},signals:{},description:'Nó ideal que une os terminais do circuito de armadura.'},
        mc_motor:{name:'Motor CC com indutância',group:'Motor CC — máquinas',prefix:'M',profile:'motorcc',ports:{...terminals,measure:out},
            params:{R:p('Resistência','Ω',1.2,0.5,10,0.1),L:p('Indutância','H',0.02,0.01,0.2,0.001),K:p('Constante eletromecânica','SI',0.12,0.05,0.5,0.01),J:p('Inércia','kg·m²',0.02,0.005,0.2,0.001),B:p('Atrito viscoso','N·m·s/rad',0.002,0.001,0.1,0.001),load:p('Torque resistente','N·m',0.3,0,5,0.1)},
            signals:{R:s('Resistência','Ω','RW'),L:s('Indutância','H','RW'),K:s('Constante','','RW'),J:s('Inércia','kg·m²','RW'),B:s('Atrito','','RW'),load:s('Carga','N·m','RW'),voltage:s('Tensão','V'),current:s('Corrente','A'),rpm:s('Rotação','rpm'),torque:s('Torque','N·m'),emf:s('FCEM','V'),power:s('Potência','W')},measure:'rpm',
            description:'Equações diferenciais de corrente e rotação, integradas com passo de 0,5 ms. Modelo do SIM 02.'},

        battery: { name: 'Bateria CC', group: 'Elétrica CC', prefix: 'BAT', ports: dc, params: sourceParams, signals: sourceSignals,
            description: 'Fonte de Thévenin; tensão constante, sem modelo de capacidade ou recarga.' },
        generator: { name: 'Gerador CC', group: 'Elétrica CC', prefix: 'G', ports: dc, params: sourceParams, signals: sourceSignals,
            description: 'Fonte CC equivalente com resistência interna e comando liga/desliga.' },
        breaker: { name: 'Disjuntor', group: 'Elétrica CC', prefix: 'DJ', ports: dc,
            params: { closed: p('Fechado inicialmente (0/1)', '', 0, 0, 1), trip: p('Corrente de disparo', 'A', 20, 0.1, 500, 0.1) },
            signals: { closed: s('Fechado', '', 'RW'), tripped: s('Disparado'), current: s('Corrente', 'A') },
            description: 'Contato idealizado de baixa resistência; dispara por sobrecorrente instantânea (sem curva térmica).' },
        bus: { name: 'Barramento', group: 'Elétrica CC', prefix: 'BUS',
            ports: { a: dc.a, b: dc.b, top: port('Derivação superior', 'dc', 0, -20), bottom: port('Derivação inferior', 'dc', 0, 20) },
            params: {}, signals: {}, description: 'Todos os terminais pertencem ao mesmo nó elétrico.' },
        lamp: { name: 'Lâmpada', group: 'Elétrica CC', prefix: 'L',
            ports: { ...dc, measure: out },
            params: { voltage: p('Tensão nominal', 'V', 24, 1, 120, 1), power: p('Potência nominal', 'W', 12, 0.1, 500, 0.1) },
            signals: { voltage: s('Tensão', 'V'), current: s('Corrente', 'A'), power: s('Potência', 'W') },
            measure: 'power', description: 'Carga resistiva R = Vnom²/Pnom; brilho proporcional à potência.' },
        resistor: { name: 'Resistor', group: 'Elétrica CC', prefix: 'R', ports: { ...dc, measure: out },
            params: { resistance: p('Resistência', 'Ω', 10, 0.2, 10000, 0.1) },
            signals: { voltage: s('Tensão', 'V'), current: s('Corrente', 'A'), power: s('Potência', 'W') },
            measure: 'current', description: 'Carga resistiva linear, sem dependência térmica.' },
        motor: { name: 'Motor CC', group: 'Eletromecânica', prefix: 'M',
            ports: { ...dc, shaft: port('Eixo mecânico', 'shaft', 0, -32, 'out'), measure: out },
            params: {
                resistance: p('Resistência da armadura', 'Ω', 1.2, 0.2, 50, 0.1),
                k: p('Constante de torque / FCEM', 'SI', 0.12, 0.01, 1, 0.01),
                inertia: p('Inércia do rotor', 'kg·m²', 0.05, 0.02, 10, 0.01),
                friction: p('Atrito viscoso', 'N·m·s/rad', 0.002, 0, 1, 0.001),
                load: p('Torque resistente adicional', 'N·m', 0.2, 0, 100, 0.01)
            },
            signals: { voltage: s('Tensão', 'V'), current: s('Corrente', 'A'), rpm: s('Rotação', 'rpm'), torque: s('Torque eletromagnético', 'N·m'), load: s('Torque resistente', 'N·m') },
            measure: 'rpm', description: 'Armadura quase-estática e dinâmica de rotação por inércia, FCEM, atrito e carga. Sem indutância ou saturação.' },
        pump: { name: 'Bomba centrífuga', group: 'Hidráulica', prefix: 'P',
            ports: { inlet: port('Sucção', 'fluid', -40, 0, 'in'), outlet: port('Descarga', 'fluid', 40, 0, 'out'),
                shaft: port('Eixo acionado', 'shaft', 0, -32, 'in'), measure: out },
            params: { nominal: p('Rotação nominal', 'rpm', 1500, 100, 10000, 10),
                head: p('Pressão a vazão zero', 'kPa', 60, 0.1, 1000, 0.1),
                curve: p('Coeficiente da curva', 'kPa/(L/s)²', 20, 0.1, 10000, 0.1),
                efficiency: p('Rendimento', '', 0.7, 0.1, 1, 0.05) },
            signals: { rpm: s('Rotação', 'rpm'), flow: s('Vazão', 'L/s'), pressure: s('Elevação de pressão', 'kPa'), load: s('Torque no eixo', 'N·m') },
            measure: 'flow', description: 'Curva quadrática da bomba e afinidade com a rotação. Exige eixo e circuito fechado retornando ao mesmo tanque.' },
        tank: { name: 'Tanque', group: 'Hidráulica', prefix: 'TQ',
            ports: { inlet: port('Retorno', 'fluid', -40, 0, 'in'), outlet: port('Saída', 'fluid', 40, 0, 'out') },
            params: {}, signals: { flow: s('Vazão de recirculação', 'L/s') },
            description: 'Reservatório atmosférico de referência; sem variação de nível neste modelo de recirculação.' },
        pipe: { name: 'Tubulação', group: 'Hidráulica', prefix: 'TB',
            ports: { inlet: port('Entrada', 'fluid', -40, 0, 'in'), outlet: port('Saída', 'fluid', 40, 0, 'out') },
            params: { loss: p('Coeficiente de perda', 'kPa/(L/s)²', 5, 0.01, 10000, 0.1) },
            signals: { flow: s('Vazão', 'L/s'), pressure: s('Perda de pressão', 'kPa') },
            description: 'Perda de pressão quadrática em regime hidráulico estacionário.' },
        valve: { name: 'Válvula', group: 'Hidráulica', prefix: 'V',
            ports: { inlet: port('Entrada', 'fluid', -40, 0, 'in'), outlet: port('Saída', 'fluid', 40, 0, 'out') },
            params: { loss: p('Coeficiente a plena abertura', 'kPa/(L/s)²', 10, 0.01, 10000, 0.1), opening: p('Abertura inicial', '%', 100, 0, 100) },
            signals: { opening: s('Abertura', '%', 'RW', 100), flow: s('Vazão', 'L/s'), pressure: s('Perda de pressão', 'kPa') },
            description: 'Perda quadrática proporcional ao inverso da abertura ao quadrado; fechada bloqueia a vazão.' },
        meter: { name: 'Indicador', group: 'Instrumentação', prefix: 'IND',
            ports: { input: port('Entrada de medição', 'signal', 0, -32, 'in') },
            params: {}, signals: { value: s('Valor medido') },
            description: 'Exibe o sinal da porta de medição conectada: corrente, potência, rotação ou vazão.' },
        text: { name: 'Texto', group: 'Interface', prefix: 'TXT', ports: {}, params: {}, signals: {},
            description: 'Rótulo livre na IHM, sem efeito físico.' }
    };
    const domains = {
        dc: { label: 'Elétrica CC', color: '#e5a65c' },
        bc:{label:'Distribuição BC',color:'#e5a65c'},
        armature:{label:'Circuito de armadura',color:'#e5a65c'},
        shaft: { label: 'Eixo mecânico', color: '#d39cf5' },
        fluid: { label: 'Hidráulica', color: '#48b6eb' },
        signal: { label: 'Sinal de medição', color: '#8dd4ac' }
    };

    function make(type, id, x, y) {
        const def = types[type];
        return { id, type, label: id, x, y, rotation: 0, scale: 1,
            params: Object.fromEntries(Object.entries(def.params).map(([key, v]) => [key, v.value])) };
    }
    const signalName = (id, key) => id + '_' + key;
    const compatibility = {
    "bc": [
        {
            "name": "rpm",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "rpm"
        },
        {
            "name": "dg2_rpm",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "dg2_rpm"
        },
        {
            "name": "dge_rpm",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "dge_rpm"
        },
        {
            "name": "engine",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "engine"
        },
        {
            "name": "dg2_engine",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "dg2_engine"
        },
        {
            "name": "dge_engine",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "dge_engine"
        },
        {
            "name": "voltage",
            "access": "R",
            "type": "number",
            "unit": "V",
            "description": "voltage"
        },
        {
            "name": "bus",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "bus"
        },
        {
            "name": "power",
            "access": "R",
            "type": "number",
            "unit": "kW",
            "description": "power"
        },
        {
            "name": "current_a",
            "access": "R",
            "type": "number",
            "unit": "A",
            "description": "current_a"
        },
        {
            "name": "converter1_kw",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "converter1_kw"
        },
        {
            "name": "converter2_kw",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "converter2_kw"
        },
        {
            "name": "CPI1",
            "access": "RW",
            "type": "number",
            "unit": "kΩ",
            "description": "CPI1"
        },
        {
            "name": "CPI2",
            "access": "RW",
            "type": "number",
            "unit": "kΩ",
            "description": "CPI2"
        },
        {
            "name": "DJ_01",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_01"
        },
        {
            "name": "DJ_02",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_02"
        },
        {
            "name": "DJ_03",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_03"
        },
        {
            "name": "DJ_04",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_04"
        },
        {
            "name": "DJ_05",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_05"
        },
        {
            "name": "DJ_06",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_06"
        },
        {
            "name": "DJ_07",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_07"
        },
        {
            "name": "DJ_08",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_08"
        },
        {
            "name": "DJ_09",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_09"
        },
        {
            "name": "DJ_10",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_10"
        },
        {
            "name": "DJ_11",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_11"
        },
        {
            "name": "DJ_12",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_12"
        },
        {
            "name": "DJ_13",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_13"
        },
        {
            "name": "DJ_14",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_14"
        },
        {
            "name": "DJ_15",
            "access": "RW",
            "type": "number",
            "unit": "",
            "description": "DJ_15"
        },
        {
            "name": "interlock",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "0 normal; 1 fechamento bloqueado; 2 partida bloqueada"
        },
        {
            "name": "frequency",
            "access": "R",
            "type": "number",
            "unit": "Hz",
            "description": "Frequência (não modelada)"
        },
        {
            "name": "overload",
            "access": "R",
            "type": "number",
            "unit": "",
            "description": "Sobrecarga ilustrativa"
        }
    ],
    "motorcc": [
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
    ]
};
    function catalog(project) {
        const result = [{ name: 'time_s', access: 'R', type: 'number', unit: 's', description: 'Tempo simulado' }];
        for (const o of project.objects) {
            for (const [key, signal] of Object.entries(types[o.type].signals)) {
                let unit = signal.unit;
                if (o.type === 'meter' && key === 'value') {
                    const connection = project.connections.find(c => c.to.id === o.id && c.to.port === 'input');
                    const source = connection && project.objects.find(v => v.id === connection.from.id);
                    if (source) unit = types[source.type].signals[types[source.type].measure]?.unit || '';
                }
                result.push({ name: signalName(o.id, key), access: signal.access, type: 'number', unit, description: o.label + ' — ' + signal.label });
            }
        }
        const aliases=compatibility[project.profile]||[];
        const seen=new Set(aliases.map(s=>s.name));
        return [...aliases,...result.filter(s=>!seen.has(s.name))];
    }
    // Quadros são anotações geométricas do projeto, não nós elétricos.
    const insideBoard=(o,b)=>o.x>=b.x&&o.x<=b.x+b.width&&o.y>=b.y&&o.y<=b.y+b.height;
    function assignBoardAt(project,o) {
        if(o.type==='text')return;
        const manual=project.boards||[];
        const b=manual.find(b=>insideBoard(o,b));
        if(b)o.board=b.name;
        else if(manual.some(b=>b.name===o.board))delete o.board;
    }
    function putBoard(project,rect,oldName=rect.name) {
        // Recalcula a associação pelo centro do símbolo ao traçar/redesenhar.
        const name=rect.name.trim();
        const next={...rect,name};
        project.boards=[...(project.boards||[]).filter(b=>b.name!==oldName),next];
        for(const o of project.objects) {
            if(o.type==='text')continue;
            if(insideBoard(o,next))o.board=name;
            else if(o.board===oldName||o.board===name)delete o.board;
        }
        return validate(project);
    }
    function deleteBoard(project,name) {
        project.boards=(project.boards||[]).filter(b=>b.name!==name);
        for(const o of project.objects)if(o.board===name)delete o.board;
        return project;
    }
    function validate(project) {
        if (!project || project.schema !== 'cbt.visual/1' || typeof project.name !== 'string' ||
            !/^[A-Za-z0-9_]{1,40}$/.test(project.name) || !Array.isArray(project.objects) || !Array.isArray(project.connections) ||
            project.objects.length > 80 || project.connections.length > 320) throw Error('Projeto visual inválido (limite: 80 objetos, 320 conexões).');
        if (project.profile!==undefined&&!['bc','motorcc'].includes(project.profile)) throw Error('Perfil visual inválido');
        if(project.boards!==undefined) {
            if(!Array.isArray(project.boards)||project.boards.length>40)throw Error('Limite de 40 quadros.');
            const seen=new Set();
            for(const b of project.boards) {
                if(!b||typeof b.name!=='string'||!b.name.trim()||b.name!==b.name.trim()||b.name.length>60||
                    seen.has(b.name)||![b.x,b.y,b.width,b.height].every(Number.isFinite)||
                    b.x<0||b.y<0||b.width<60||b.height<60||b.x+b.width>2400||b.y+b.height>1600)
                    throw Error('Quadro inválido. Verifique nome, dimensões e posição.');
                seen.add(b.name);
            }
            for(const [i,a] of project.boards.entries())for(const b of project.boards.slice(i+1))
                if(a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height)
                    throw Error('Os limites dos quadros não podem se sobrepor.');
        }
        const objects = new Map();
        for (const o of project.objects) {
            if (!o || !Object.hasOwn(types, o.type) || !/^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(o.id) || objects.has(o.id) ||
                typeof o.label !== 'string' || o.label.length > 100 || ![o.x, o.y, o.rotation, o.scale].every(Number.isFinite) ||
                o.x < 0 || o.y < 0 || o.x > 2400 || o.y > 1600 || ![0,90,180,270].includes(o.rotation) || o.scale < 0.5 || o.scale > 2 ||
                !o.params || typeof o.params !== 'object') throw Error('Objeto inválido: ' + (o?.id || '?'));
            const def = types[o.type];
            // Identificação física/funcional de quadro: metadado exclusivamente gráfico.
            if (o.board!==undefined && (typeof o.board!=='string' || o.board.length>60))
                throw Error('Identificação de quadro inválida: '+o.id);
            if (o.visualKind!==undefined && (o.type!=='bc_load'||!['board','converter_dcac','reserve_output','external_interface'].includes(o.visualKind)))
                throw Error('Simbologia visual inválida: '+o.id);
            if ((def.profile||null)!==(project.profile||null) && !['text','meter'].includes(o.type)) throw Error('Componente incompatível com o perfil: '+o.id);
            if(project.profile==='motorcc'&&['mc_source','mc_breaker','mc_motor'].includes(o.type)&&[...objects.values()].some(v=>v.type===o.type))throw Error('O circuito SIM 02 admite uma bateria, um disjuntor e um motor.');
            if(o.type==='bc_gen'&&o.params.ready>o.params.nominal)throw Error('Limiar de rotação acima do nominal: '+o.id);
            if(o.type==='bc_cpi'&&o.params.fault>o.params.alarm)throw Error('Limiar de falha acima do alarme: '+o.id);
            for (const [key, d] of Object.entries(def.params)) {
                const value = o.params[key];
                if (!Number.isFinite(value) || value < d.min || value > d.max || (d.max === 1 && d.min === 0 && d.step === 1 && !Number.isInteger(value)))
                    throw Error(o.id + ': parâmetro inválido — ' + d.label);
            }
            if (Object.keys(o.params).some(k => !Object.hasOwn(def.params, k))) throw Error('Parâmetro desconhecido: ' + o.id);
            objects.set(o.id, o);
        }
        const keys = new Set(), used = new Set(), ids = new Set();
        for (const c of project.connections) {
            if (!c || typeof c.id !== 'string' || !/^[A-Za-z0-9_]{1,40}$/.test(c.id) || ids.has(c.id)) throw Error('Identificador de ligação inválido');
            ids.add(c.id);
            const a = objects.get(c.from?.id), b = objects.get(c.to?.id);
            const pa = a && Object.hasOwn(types[a.type].ports,c.from.port) && types[a.type].ports[c.from.port], pb = b && Object.hasOwn(types[b.type].ports,c.to.port) && types[b.type].ports[c.to.port];
            if (!pa || !pb || a.id === b.id || pa.domain !== pb.domain || (!['dc','bc','armature'].includes(pa.domain) && (pa.direction !== 'out' || pb.direction !== 'in')))
                throw Error('Conexão incompatível: ' + c.id);
            const endpoints = [a.id + ':' + c.from.port, b.id + ':' + c.to.port];
            const key = endpoints.slice().sort().join('|');
            if (keys.has(key)) throw Error('Conexão duplicada');
            keys.add(key);
            for (let i = 0; i < 2; i++) {
                const limited = pa.domain === 'fluid' || pa.domain === 'shaft' || (pa.domain === 'signal' && i === 1);
                if (limited && used.has(endpoints[i])) throw Error('Porta já conectada: ' + endpoints[i]);
                if (limited) used.add(endpoints[i]);
            }
        }
        return project;
    }
    function warnings(project) {
        const linked = new Set(project.connections.flatMap(c => [c.from.id + ':' + c.from.port, c.to.id + ':' + c.to.port]));
        return project.objects.flatMap(o => Object.entries(types[o.type].ports)
            .filter(([key, p]) => (p.domain !== 'signal' || p.direction === 'in') && !['bus','bc_bus','mc_bus'].includes(o.type) && !(o.type === 'motor' && key === 'shaft') && !linked.has(o.id + ':' + key))
            .map(([, p]) => o.id + ': ' + p.label + ' não conectado.'));
    }
    return { types, domains, make, catalog, validate, warnings, signalName, assignBoardAt, putBoard, deleteBoard };
});

},
"custom":function(module,exports,require){
'use strict';
// Extensão opcional; exporte uma função afterStep para personalizar.
module.exports = null;

},
"profiles":function(module,exports,require){
/* Perfis de engenharia especializados. Ambos derivam a topologia dos objetos e
 * das conexões de projeto.json. As equações e aliases preservam os SIMs legados. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./library'));
    else root.CBTProfiles=factory(root.CBTLibrary);
})(globalThis,function(lib){
    'use strict';
    const {types,signalName:sig}=lib;
    const RPM=60/(2*Math.PI);
    function graph(project,domain,busType,closed) {
        // União de terminais por fios, nós e contatos fechados.
        const nodes=new Map();
        const key=(id,p)=>id+':'+p;
        const find=k=>{if(!nodes.has(k))return null;while(nodes.get(k)!==k)k=nodes.get(k);return k;};
        const union=(a,b)=>{const x=find(a),y=find(b);if(x!==null&&y!==null&&x!==y)nodes.set(x,y);};
        for(const o of project.objects)for(const [p,d] of Object.entries(types[o.type].ports)){
            if(d.domain===domain)nodes.set(key(o.id,p),key(o.id,p));
        }
        for(const o of project.objects){
            const ports=Object.keys(types[o.type].ports).filter(p=>types[o.type].ports[p].domain===domain);
            if(o.type===busType)for(const p of ports.slice(1))union(key(o.id,ports[0]),key(o.id,p));
            if(closed(o))union(key(o.id,'a'),key(o.id,'b'));
        }
        for(const c of project.connections)union(key(c.from.id,c.from.port),key(c.to.id,c.to.port));
        return {node:(id,p)=>find(key(id,p)),same:(a,ap,b,bp)=>{const x=find(key(a,ap));return x!==null&&x===find(key(b,bp));}};
    }
    function signalMeters(project,values){
        const map=new Map(project.objects.map(o=>[o.id,o]));
        for(const o of project.objects.filter(o=>o.type==='meter')){
            const c=project.connections.find(c=>c.to.id===o.id&&c.to.port==='input');
            const source=c&&map.get(c.from.id), measure=source&&types[source.type].measure;
            values[sig(o.id,'value')]=measure?Number(values[sig(source.id,measure)])||0:0;
        }
    }
    function bcModel(project,extension) {
        const objects=project.objects, map=new Map(objects.map(o=>[o.id,o]));
        const gens=objects.filter(o=>o.type==='bc_gen'), breakers=objects.filter(o=>o.type==='bc_breaker');
        const cpis=objects.filter(o=>o.type==='bc_cpi');
        let engine={},rpm={},closed={},iso={},interlock=0,network,live=new Set(),values={};
        const isClosed=o=>o.type==='bc_breaker'&&!!closed[o.id];
        const ready=o=>rpm[o.id]>=o.params.ready;
        function networkFor(b){return graph(project,'bc','bc_bus',o=>o.type==='bc_breaker'&&!!b[o.id]);}
        function parallel(b,e){
            const g=networkFor(b),active=new Set();
            for(const o of gens)if(e[o.id]||ready(o)){
                const n=g.node(o.id,'out');if(active.has(n))return true;active.add(n);
            }
            return false;
        }
        function calculate(){
            network=networkFor(closed);live=new Set(gens.filter(ready).map(o=>network.node(o.id,'out')));
        }
        const energized=(id,port)=>{const n=network.node(id,port);return n!==null&&live.has(n);};
        const unit=id=>map.get(id);
        const en=id=>{const o=unit(id);if(!o)return false;const p=Object.keys(types[o.type].ports).find(p=>types[o.type].ports[p].domain==='bc');return !!p&&energized(id,p);};
        const b=n=>!!closed['DJ_'+String(n).padStart(2,'0')];
        const cp=id=>unit(id)?.params;
        function refresh(){
            values={};
            for(const o of objects){
                const id=o.id,q=o.params;
                if(o.type==='bc_gen')Object.assign(values,{[sig(id,'engine')]:+!!engine[id],[sig(id,'rpm')]:rpm[id],[sig(id,'energized')]:+ready(o)});
                if(o.type==='bc_bus')Object.assign(values,{[sig(id,'energized')]:+en(id),[sig(id,'voltage')]:en(id)?q.voltage:0});
                if(o.type==='bc_breaker')Object.assign(values,{[sig(id,'closed')]:+!!closed[id],[sig(id,'energized')]:+(energized(id,'a')||energized(id,'b')),[sig(id,'side_a')]:+energized(id,'a'),[sig(id,'side_b')]:+energized(id,'b')});
                if(o.type==='bc_load')Object.assign(values,{[sig(id,'energized')]:+en(id),[sig(id,'power')]:en(id)?q.power:0});
                if(o.type==='bc_cpi')Object.assign(values,{[sig(id,'isolation')]:iso[id],[sig(id,'alarm')]:+(iso[id]<q.alarm),[sig(id,'fault')]:+(iso[id]<q.fault)});
            }
            for(const c of project.connections)if(types[unit(c.from.id).type].ports[c.from.port].domain==='bc')values['wire_'+c.id+'_energized']=+energized(c.from.id,c.from.port);
            // Aliases históricos: a identificação é pelo ID visual, nunca por posição.
            const bus=en('DCMS_E3'),v=bus?(cp('DCMS_E3')?.voltage??24):0;
            const power=objects.filter(o=>o.type==='bc_load').reduce((sum,o)=>sum+(en(o.id)?o.params.power:0),0);
            Object.assign(values,{rpm:rpm.DG1||0,dg2_rpm:rpm.DG2||0,dge_rpm:rpm.DGE||0,
                engine:+!!engine.DG1,dg2_engine:+!!engine.DG2,dge_engine:+!!engine.DGE,
                voltage:v,bus:+bus,power,current_a:v?Math.round(power*100000/v)/100:0,
                converter1_kw:values.DCAC1_power||0,converter2_kw:values.DCAC2_power||0,
                CPI1:iso.CPI1??850,CPI2:iso.CPI2??900,frequency:0,overload:+(bus&&power>100),interlock});
            for(let i=1;i<=15;i++)values['DJ_'+String(i).padStart(2,'0')]=+b(i);
            const n1=en('DGMS1'),n2=en('DGMS2'),n3=bus;
            const alive=id=>{const o=unit(id);return o?.type==='bc_gen'&&ready(o);};
            const flags={dg1:alive('DG1'),dg2:alive('DG2'),dge:alive('DGE'),dg1_line:en('DG1'),dg2_line:en('DG2'),
                dgms_bus:n1,dgms1_bus:n1,dgms2_bus:n2,dgms2_out_e4:en('DCMS_E4'),dgms2_tie:en('TIE'),
                dgms1_out:(n1&&b(3))||(n3&&b(4)),dcms_bus:n3,dcms_e3_bus:n3,dcss_e3_line:n3&&b(5),dge_line:en('DGE'),
                dj07_upper:n3,dj07_lower:en('DCMS_NE3'),dj11_upper:en('DCMS_NE3'),dj11_lower:en('DCSS_NE3'),
                dj08_upper:n3,dj08_lower:en('DGE'),dj09_lower:en('DCAC1'),dj10_lower:en('DCAC2'),dj06_lower:en('DCMS1'),
                dcss_ext:en('DCSS_NE3'),acdc1:en('DCAC1'),acdc2:en('DCAC2'),qe200_dcss:false,dcms_ne3:en('DCMS_NE3'),
                dcms_e4:en('DCMS_E4'),dcms_e3:n3,dcms1:en('DCMS1'),dcss_e3:n3&&b(5),dcss_ne3:en('DCSS_NE3')};
            for(const [k,v] of Object.entries(flags))values['en_'+k]=+!!v;
            for(let i=1;i<=2;i++){values['cpi'+i+'_alarm']=values['CPI'+i+'_alarm']||0;values['cpi'+i+'_fault']=values['CPI'+i+'_fault']||0;}
            signalMeters(project,values);
        }
        function reset(){
            engine={};rpm={};closed={};iso={};interlock=0;
            for(const o of gens){engine[o.id]=!!o.params.engine;rpm[o.id]=0;}
            for(const o of breakers)closed[o.id]=!!o.params.closed;
            for(const o of cpis)iso[o.id]=o.params.isolation;
            calculate();refresh();
        }
        function step(dt){
            if(!Number.isFinite(dt)||dt<=0||dt>3600)throw Error('Passo inválido');
            let changed=false;
            for(const o of gens){
                const was=ready(o),q=o.params,target=engine[o.id]?q.nominal:0;
                rpm[o.id]+=(1-Math.pow(q.response,dt/.5))*(target-rpm[o.id]);
                if(Math.abs(rpm[o.id]-target)<.5)rpm[o.id]=target;
                changed||=was!==ready(o);
            }
            if(changed)calculate();
            // As grandezas derivadas são atualizadas sob demanda para evitar
            // trabalho de desenho/catalogação a cada subpasso de 1 ms.
            stale=true;
            if(extension)extension({dt,project,state:state()});
        }
        let stale=false;
        function state(){if(stale){refresh();stale=false;}return {...values};}
        function set(name,value){
            interlock=0;
            try{
                if(!Number.isFinite(value))throw Error('Valor inválido');
                const alias={engine:'DG1_engine',dg2_engine:'DG2_engine',dge_engine:'DGE_engine',CPI1:'CPI1_isolation',CPI2:'CPI2_isolation'};
                let key=alias[name]||name;
                if(/^DJ_\d{2}$/.test(key))key+='_closed';
                const o=objects.find(o=>Object.keys(types[o.type].signals).some(k=>sig(o.id,k)===key));
                if(!o)throw Error('Sinal inválido');
                if(o.type==='bc_cpi'&&key===sig(o.id,'isolation')){
                    if(value<0||value>100000)throw Error('Isolamento fora da faixa');
                    iso[o.id]=value;
                }else if(o.type==='bc_gen'&&key===sig(o.id,'engine')){
                    if(![0,1].includes(value))throw Error('Use 0 ou 1');
                    const trial={...engine,[o.id]:!!value};
                    if(value&&parallel(closed,trial)){interlock=2;throw Error('Intertravamento: partida bloqueada');}
                    engine=trial;
                }else if(o.type==='bc_breaker'&&key===sig(o.id,'closed')){
                    if(![0,1].includes(value))throw Error('Use 0 ou 1');
                    const trial={...closed,[o.id]:!!value};
                    if(value&&parallel(trial,engine)){interlock=1;throw Error('Intertravamento: fechamento bloqueado');}
                    closed=trial;
                }else throw Error('Sinal não comandável');
                calculate();
            }finally{refresh();stale=false;}
        }
        reset();
        return {profile:'bc',defaultSpeed:5,timeStep:.001,step,reset,set,state,diagnostics:()=>lib.warnings(project)};
    }

    function motorModel(project,extension){
        const objects=project.objects, source=objects.find(o=>o.type==='mc_source'),breaker=objects.find(o=>o.type==='mc_breaker'),motor=objects.find(o=>o.type==='mc_motor');
        const defaults={voltage:24,R:1.2,L:.02,K:.12,J:.02,B:.002,load:.3,limit:30};
        const p={...defaults,...(motor?.params||{}),voltage:source?.params.voltage??24,limit:breaker?.params.limit??30};
        let current=0,omega=0,closed=!!breaker?.params.closed,fault=0,connected=false;
        function topology(){
            if(!source||!motor||!breaker||!closed){connected=false;return;}
            const g=graph(project,'armature','mc_bus',o=>o===breaker&&closed);
            const a=g.node(source.id,'a'),z=g.node(source.id,'b');
            connected=a!==z&&g.same(source.id,'a',motor.id,'a')&&g.same(source.id,'b',motor.id,'b');
        }
        function reset(){current=0;omega=0;closed=!!breaker?.params.closed;fault=0;topology();}
        function substep(dt){
            if(connected){
                current+=dt*(p.voltage-p.R*current-p.K*omega)/p.L;
                if(Math.abs(current)>p.limit){closed=false;fault=1;current=0;topology();}
            }else current=0;
            omega=Math.max(0,omega+dt*(p.K*current-p.B*omega-p.load)/p.J);
        }
        function step(dt){
            if(!Number.isFinite(dt)||dt<=0||dt>1)throw Error('Passo inválido');
            const n=Math.max(1,Math.ceil(dt/.0005-1e-10)),h=dt/n;
            for(let i=0;i<n;i++)substep(h);
            if(extension)extension({dt,project,state:state()});
        }
        function state(){
            const rpm=omega*RPM,torque=p.K*current,emf=p.K*omega,power=connected?p.voltage*current:0,motorVoltage=connected?p.voltage:emf;
            const values={...p,current,omega,closed,fault,rpm,torque,emf,power,motorVoltage,DJ_01:+closed};
            if(source)Object.assign(values,{[sig(source.id,'voltage')]:p.voltage,[sig(source.id,'current')]:current});
            if(breaker)Object.assign(values,{[sig(breaker.id,'closed')]:+closed,[sig(breaker.id,'tripped')]:fault,[sig(breaker.id,'current')]:current,[sig(breaker.id,'limit')]:p.limit});
            if(motor)for(const [key,value] of Object.entries({...p,voltage:motorVoltage,current,rpm,torque,emf,power}))if(Object.hasOwn(types.mc_motor.signals,key))values[sig(motor.id,key)]=value;
            signalMeters(project,values);return values;
        }
        const ranges={voltage:[0,48],R:[.5,10],L:[.01,.2],K:[.05,.5],J:[.005,.2],B:[.001,.1],load:[0,5],limit:[1,100]};
        function set(name,value){
            let key=name;
            if(name==='DJ_01'||name==='closed'||(breaker&&name===sig(breaker.id,'closed'))){
                if(!breaker||![0,1].includes(value)||(value===1&&fault))throw Error('Comando recusado');
                closed=!!value;topology();if(!connected)current=0;return;
            }
            if(source&&name===sig(source.id,'voltage'))key='voltage';
            if(breaker&&name===sig(breaker.id,'limit'))key='limit';
            if(motor&&name.startsWith(motor.id+'_'))key=name.slice(motor.id.length+1);
            // Somente parâmetros explicitamente comandáveis; não confundir a tensão medida no motor.
            if(motor&&name===sig(motor.id,'voltage'))throw Error('Sinal não comandável');
            const r=ranges[key];
            if(!r||!Number.isFinite(value)||value<r[0]||value>r[1])throw Error('Parâmetro inválido');
            p[key]=value;
        }
        reset();
        function diagnostics(){
            const notes=lib.warnings(project);
            if(!source||!breaker||!motor)notes.push('SIM 02 necessita bateria, disjuntor e motor.');
            else {
                const g=graph(project,'armature','mc_bus',o=>o===breaker);
                if(!g.same(source.id,'a',motor.id,'a')||!g.same(source.id,'b',motor.id,'b')||g.same(source.id,'a',source.id,'b'))notes.push('Circuito de armadura não fecha corretamente.');
                const open=graph(project,'armature','mc_bus',()=>false);
                if(open.same(source.id,'a',motor.id,'a')&&open.same(source.id,'b',motor.id,'b'))notes.push('Disjuntor em bypass; revise as conexões.');
            }
            return notes;
        }
        return {profile:'motorcc',defaultSpeed:2,timeStep:.0005,step,reset,set,state,diagnostics};
    }
    function createModel(project,extension){lib.validate(project);return project.profile==='bc'?bcModel(project,extension):motorModel(project,extension);}
    return {createModel};
});

}
};const cache={};function req(id){id=id.replace(/^\.\//,'').replace(/\.js$/,'');if(!mods[id])throw Error('Módulo '+id);if(!cache[id]){let m=cache[id]={exports:{}};mods[id](m,m.exports,req);}return cache[id].exports;}
const runtime=req('runtime')(req('model')());const identity="cbt_simulation_studio/SIM_01";const signals=[
    {
        "name": "rpm",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "rpm"
    },
    {
        "name": "dg2_rpm",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "dg2_rpm"
    },
    {
        "name": "dge_rpm",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "dge_rpm"
    },
    {
        "name": "engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "engine"
    },
    {
        "name": "dg2_engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "dg2_engine"
    },
    {
        "name": "dge_engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "dge_engine"
    },
    {
        "name": "voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "voltage"
    },
    {
        "name": "bus",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "bus"
    },
    {
        "name": "power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "power"
    },
    {
        "name": "current_a",
        "access": "R",
        "type": "number",
        "unit": "A",
        "description": "current_a"
    },
    {
        "name": "converter1_kw",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "converter1_kw"
    },
    {
        "name": "converter2_kw",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "converter2_kw"
    },
    {
        "name": "CPI1",
        "access": "RW",
        "type": "number",
        "unit": "kΩ",
        "description": "CPI1"
    },
    {
        "name": "CPI2",
        "access": "RW",
        "type": "number",
        "unit": "kΩ",
        "description": "CPI2"
    },
    {
        "name": "DJ_01",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_01"
    },
    {
        "name": "DJ_02",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_02"
    },
    {
        "name": "DJ_03",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_03"
    },
    {
        "name": "DJ_04",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_04"
    },
    {
        "name": "DJ_05",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_05"
    },
    {
        "name": "DJ_06",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_06"
    },
    {
        "name": "DJ_07",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_07"
    },
    {
        "name": "DJ_08",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_08"
    },
    {
        "name": "DJ_09",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_09"
    },
    {
        "name": "DJ_10",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_10"
    },
    {
        "name": "DJ_11",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_11"
    },
    {
        "name": "DJ_12",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_12"
    },
    {
        "name": "DJ_13",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_13"
    },
    {
        "name": "DJ_14",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_14"
    },
    {
        "name": "DJ_15",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ_15"
    },
    {
        "name": "interlock",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "0 normal; 1 fechamento bloqueado; 2 partida bloqueada"
    },
    {
        "name": "frequency",
        "access": "R",
        "type": "number",
        "unit": "Hz",
        "description": "Frequência (não modelada)"
    },
    {
        "name": "overload",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "Sobrecarga ilustrativa"
    },
    {
        "name": "time_s",
        "access": "R",
        "type": "number",
        "unit": "s",
        "description": "Tempo simulado"
    },
    {
        "name": "DG2_engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DG2 — Comando de partida"
    },
    {
        "name": "DG2_rpm",
        "access": "R",
        "type": "number",
        "unit": "rpm",
        "description": "DG2 — Rotação"
    },
    {
        "name": "DG2_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DG2 — Em serviço"
    },
    {
        "name": "DG1_engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DG1 — Comando de partida"
    },
    {
        "name": "DG1_rpm",
        "access": "R",
        "type": "number",
        "unit": "rpm",
        "description": "DG1 — Rotação"
    },
    {
        "name": "DG1_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DG1 — Em serviço"
    },
    {
        "name": "DGE_engine",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DGE — Comando de partida"
    },
    {
        "name": "DGE_rpm",
        "access": "R",
        "type": "number",
        "unit": "rpm",
        "description": "DGE — Rotação"
    },
    {
        "name": "DGE_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DGE — Em serviço"
    },
    {
        "name": "DJ_12_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-12 — Fechado"
    },
    {
        "name": "DJ_12_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-12 — Energizado"
    },
    {
        "name": "DJ_12_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-12 — Terminal A energizado"
    },
    {
        "name": "DJ_12_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-12 — Terminal B energizado"
    },
    {
        "name": "DJ_01_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-01 — Fechado"
    },
    {
        "name": "DJ_01_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-01 — Energizado"
    },
    {
        "name": "DJ_01_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-01 — Terminal A energizado"
    },
    {
        "name": "DJ_01_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-01 — Terminal B energizado"
    },
    {
        "name": "DGMS2_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DGMS2 — Energizado"
    },
    {
        "name": "DGMS2_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "DGMS2 — Tensão"
    },
    {
        "name": "DGMS1_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DGMS1 — Energizado"
    },
    {
        "name": "DGMS1_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "DGMS1 — Tensão"
    },
    {
        "name": "CPI2_isolation",
        "access": "RW",
        "type": "number",
        "unit": "kΩ",
        "description": "CPI2 — Resistência de isolamento"
    },
    {
        "name": "CPI2_alarm",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "CPI2 — Alarme"
    },
    {
        "name": "CPI2_fault",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "CPI2 — Falha"
    },
    {
        "name": "CPI1_isolation",
        "access": "RW",
        "type": "number",
        "unit": "kΩ",
        "description": "CPI1 — Resistência de isolamento"
    },
    {
        "name": "CPI1_alarm",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "CPI1 — Alarme"
    },
    {
        "name": "CPI1_fault",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "CPI1 — Falha"
    },
    {
        "name": "DJ_13_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-13 — Fechado"
    },
    {
        "name": "DJ_13_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-13 — Energizado"
    },
    {
        "name": "DJ_13_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-13 — Terminal A energizado"
    },
    {
        "name": "DJ_13_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-13 — Terminal B energizado"
    },
    {
        "name": "DCMS_E4_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DCMS E4 — Energizado"
    },
    {
        "name": "DCMS_E4_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "DCMS E4 — Potência"
    },
    {
        "name": "DJ_14_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-14 — Fechado"
    },
    {
        "name": "DJ_14_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-14 — Energizado"
    },
    {
        "name": "DJ_14_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-14 — Terminal A energizado"
    },
    {
        "name": "DJ_14_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-14 — Terminal B energizado"
    },
    {
        "name": "TIE_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "Interligação — Energizado"
    },
    {
        "name": "TIE_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "Interligação — Tensão"
    },
    {
        "name": "DJ_15_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-15 — Fechado"
    },
    {
        "name": "DJ_15_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-15 — Energizado"
    },
    {
        "name": "DJ_15_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-15 — Terminal A energizado"
    },
    {
        "name": "DJ_15_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-15 — Terminal B energizado"
    },
    {
        "name": "DJ_02_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-02 — Fechado"
    },
    {
        "name": "DJ_02_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-02 — Energizado"
    },
    {
        "name": "DJ_02_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-02 — Terminal A energizado"
    },
    {
        "name": "DJ_02_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-02 — Terminal B energizado"
    },
    {
        "name": "RESERVA_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "Reserva DJ-02 — Energizado"
    },
    {
        "name": "RESERVA_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "Reserva DJ-02 — Potência"
    },
    {
        "name": "DJ_03_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-03 — Fechado"
    },
    {
        "name": "DJ_03_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-03 — Energizado"
    },
    {
        "name": "DJ_03_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-03 — Terminal A energizado"
    },
    {
        "name": "DJ_03_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-03 — Terminal B energizado"
    },
    {
        "name": "DJ_04_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-04 — Fechado"
    },
    {
        "name": "DJ_04_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-04 — Energizado"
    },
    {
        "name": "DJ_04_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-04 — Terminal A energizado"
    },
    {
        "name": "DJ_04_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-04 — Terminal B energizado"
    },
    {
        "name": "DCMS_E3_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DCMS E3 · 24 VCC — Energizado"
    },
    {
        "name": "DCMS_E3_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "DCMS E3 · 24 VCC — Tensão"
    },
    {
        "name": "QE200_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "QE200 / DCSS E3 — Energizado"
    },
    {
        "name": "QE200_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "QE200 / DCSS E3 — Potência"
    },
    {
        "name": "DJ_05_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-05 — Fechado"
    },
    {
        "name": "DJ_05_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-05 — Energizado"
    },
    {
        "name": "DJ_05_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-05 — Terminal A energizado"
    },
    {
        "name": "DJ_05_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-05 — Terminal B energizado"
    },
    {
        "name": "DJ_08_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-08 — Fechado"
    },
    {
        "name": "DJ_08_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-08 — Energizado"
    },
    {
        "name": "DJ_08_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-08 — Terminal A energizado"
    },
    {
        "name": "DJ_08_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-08 — Terminal B energizado"
    },
    {
        "name": "RAMAL_A_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": " — Energizado"
    },
    {
        "name": "RAMAL_A_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": " — Tensão"
    },
    {
        "name": "RAMAL_B_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": " — Energizado"
    },
    {
        "name": "RAMAL_B_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": " — Tensão"
    },
    {
        "name": "RAMAL_C_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": " — Energizado"
    },
    {
        "name": "RAMAL_C_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": " — Tensão"
    },
    {
        "name": "RAMAL_D_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": " — Energizado"
    },
    {
        "name": "RAMAL_D_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": " — Tensão"
    },
    {
        "name": "DJ_07_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-07 — Fechado"
    },
    {
        "name": "DJ_07_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-07 — Energizado"
    },
    {
        "name": "DJ_07_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-07 — Terminal A energizado"
    },
    {
        "name": "DJ_07_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-07 — Terminal B energizado"
    },
    {
        "name": "DCMS_NE3_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DCMS NE3 — Energizado"
    },
    {
        "name": "DCMS_NE3_voltage",
        "access": "R",
        "type": "number",
        "unit": "V",
        "description": "DCMS NE3 — Tensão"
    },
    {
        "name": "DJ_11_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-11 — Fechado"
    },
    {
        "name": "DJ_11_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-11 — Energizado"
    },
    {
        "name": "DJ_11_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-11 — Terminal A energizado"
    },
    {
        "name": "DJ_11_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-11 — Terminal B energizado"
    },
    {
        "name": "DCSS_NE3_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DCSS NE3 — Energizado"
    },
    {
        "name": "DCSS_NE3_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "DCSS NE3 — Potência"
    },
    {
        "name": "DJ_09_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-09 — Fechado"
    },
    {
        "name": "DJ_09_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-09 — Energizado"
    },
    {
        "name": "DJ_09_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-09 — Terminal A energizado"
    },
    {
        "name": "DJ_09_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-09 — Terminal B energizado"
    },
    {
        "name": "DCAC1_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DC/AC 1 — Energizado"
    },
    {
        "name": "DCAC1_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "DC/AC 1 — Potência"
    },
    {
        "name": "DJ_10_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-10 — Fechado"
    },
    {
        "name": "DJ_10_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-10 — Energizado"
    },
    {
        "name": "DJ_10_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-10 — Terminal A energizado"
    },
    {
        "name": "DJ_10_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-10 — Terminal B energizado"
    },
    {
        "name": "DCAC2_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DC/AC 2 — Energizado"
    },
    {
        "name": "DCAC2_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "DC/AC 2 — Potência"
    },
    {
        "name": "DJ_06_closed",
        "access": "RW",
        "type": "number",
        "unit": "",
        "description": "DJ-06 — Fechado"
    },
    {
        "name": "DJ_06_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-06 — Energizado"
    },
    {
        "name": "DJ_06_side_a",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-06 — Terminal A energizado"
    },
    {
        "name": "DJ_06_side_b",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DJ-06 — Terminal B energizado"
    },
    {
        "name": "DCMS1_energized",
        "access": "R",
        "type": "number",
        "unit": "",
        "description": "DCMS1 — Energizado"
    },
    {
        "name": "DCMS1_power",
        "access": "R",
        "type": "number",
        "unit": "kW",
        "description": "DCMS1 — Potência"
    }
];
return {runtime,identity,signals};
};