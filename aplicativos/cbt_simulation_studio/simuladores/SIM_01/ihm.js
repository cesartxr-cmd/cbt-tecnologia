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

/* Renderização SVG comum ao editor e à IHM publicada. A física não reside aqui. */
(function (root) {
    'use strict';
    const lib = root.CBTLibrary;
    const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
    const num = v => typeof v==='boolean'?(v?'1':'0'):Number.isFinite(v) ? Number(v.toFixed(2)).toString() : '—';
    // Símbolos de engenharia desenhados em vetores próprios, inspirados nas
    // convenções IEC 60617 e ISO 1219/14617/10628. A escala, as cores de estado,
    // as conexões de medição e o marcador de giro são adaptações de IHM CBT.
    // Os terminais mantêm exatamente as coordenadas originais da biblioteca.
    const dcMark = '<path d="M-8 9H8M-8 13H-4M-2 13H2M4 13H8" stroke-width="1.5"/>';
    const machineMark = letter => '<g class="upright"><text y="3" class="glyph">'+letter+'</text>'+dcMark+'</g>';
    const signalStub = '<path d="M0 23V32" stroke="#8dd4ac" stroke-width="1.5" stroke-dasharray="3 2"/>';
    function breakerIcon(closed=false) {
        // A cruz do contato fixo diferencia o disjuntor de uma chave simples.
        const blade = closed?'M-18 0L18 0':'M-18 0L13 -18';
        return '<path d="M-40 0H-18M18 0H40M13 -5L23 5M13 5L23 -5"/>'+
            '<circle cx="-18" r="2.2" fill="currentColor" stroke="none"/><path d="'+blade+'"/>';
    }
    const board = '<path d="M0 -40V-22"/><rect x="-30" y="-22" width="60" height="44"/>'+
        '<path d="M0 -22V-8M-17 -8H17" stroke-width="3.5"/><path d="M-12 -8V9M0 -8V9M12 -8V9"/>';
    const converter = '<path d="M0 -40V-23"/><rect x="-31" y="-23" width="62" height="46"/>'+
        '<path d="M-31 23L31 -23M-22 -10H-6M-22 -6H-18M-16 -6H-12M-10 -6H-6M6 10q4 -7 8 0t8 0" stroke-width="1.8"/>';
    // Saída de reserva: ponta aberta de circuito, sem quadro fictício.
    const reserveOutput = '<path d="M0 -40V-6"/><circle r="6" stroke-width="2.4"/>';
    // Interface externa (anotação funcional da IHM, não máquina ou fonte).
    const externalInterface = '<path d="M0 -40V-20"/><rect x="-33" y="-20" width="66" height="40" stroke-dasharray="6 3"/>'+
        '<g class="upright"><text y="6" class="glyph" style="font-size:14px">EXT</text></g>';
    const battery = '<path d="M-40 0H-15M15 0H40"/>'+
        '<path d="M-15 -18V18M-5 -10V10M5 -18V18M15 -10V10"/>'+
        '<g data-polarity="plus" transform="translate(-27 -12)"><path d="M-4 0H4M0 -4V4" stroke-width="1.5"/></g>'+
        '<g data-polarity="minus" transform="translate(27 -12)"><path d="M-4 0H4" stroke-width="1.5"/></g>';
    const machine = letter => '<path d="M-40 0H-23M23 0H40"/><circle r="23"/>'+machineMark(letter);
    const bus = '<path d="M-40 0H40" stroke-width="6"/>';
    const icons = {
        battery,
        generator: machine('G'),
        breaker: breakerIcon(),
        bus: bus+'<path d="M0 -20V20"/>',
        lamp: '<path d="M-40 0H-21M21 0H40"/><circle r="21"/><path d="M-14 -14L14 14M14 -14L-14 14"/>',
        resistor: '<path d="M-40 0H-25M25 0H40"/><rect x="-25" y="-10" width="50" height="20"/>',
        motor: machine('M')+'<path d="M-2 -23V-32M2 -23V-32" stroke-width="1.5"/>',
        // Bomba centrífuga em convenção de processo: corpo circular, sucção
        // lateral e saída tangencial. Eixo mecânico separado do fluido.
        pump: '<circle r="22"/><path d="M-40 0H-22M0 22H30V0H40"/><path d="M-2 -22V-32M2 -22V-32" stroke-width="1.5"/>',
        tank: '<path d="M-40 0H-27M27 0H40M-27 -25V25H27V-25"/><path d="M-26 -4H26" stroke-width="1.4"/>',
        pipe: '<path d="M-40 0H40" stroke-width="2.6"/>',
        // Restritor regulável: descreve a abertura contínua empregada pelo modelo.
        valve: '<path d="M-40 0H-8M8 0H40M-13 -13Q-3 0 -13 13M13 -13Q3 0 13 13M-17 18L17 -18M9 -18H17V-10"/>',
        meter: '<circle r="23"/><path d="M0 -32V-23" stroke-dasharray="3 2"/><g class="upright"><text y="6" class="glyph">IND</text></g>',
        text: '<text y="6" class="glyph">Aa</text>',
        bc_gen: '<path d="M0 23V40"/><circle r="23"/>'+machineMark('G'),
        bc_bus: bus+'<path d="M0 -20V20"/>',
        bc_breaker: breakerIcon(),
        bc_load: board,
        bc_cpi: '<path d="M0 -32V-22"/><rect x="-34" y="-22" width="68" height="44"/>'+
            '<g class="upright"><text y="1" class="glyph">CPI</text><text y="15" class="glyph" style="font-size:10px">Ω</text></g>',
        mc_source: battery,
        mc_breaker: breakerIcon(),
        mc_bus: bus+'<path d="M0 -20V20"/>',
        mc_motor: machine('M')
    };
    const symbol = (type,kind) => '<svg viewBox="-46 -42 92 84" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(type==='bc_load'&&kind?loadIcons[kind]||icons[type]:icons[type])+'</g></svg>';
    function loadVariant(object) {
        return object.visualKind || (/^DCAC[12]$/.test(object.id)?'converter_dcac':'board');
    }
    const loadIcons={board,converter_dcac:converter,reserve_output:reserveOutput,external_interface:externalInterface};
    function meterMark(unit) {
        return ({V:'V',A:'A',W:'P',kW:'P',rpm:'n','L/s':'Q',kPa:'p','kΩ':'Ω','N·m':'T','%':'%'})[unit] || 'IND';
    }
    function endpoint(object, key) {
        const p = lib.types[object.type].ports[key], angle = object.rotation * Math.PI / 180;
        return { x: object.x + object.scale * (p.x * Math.cos(angle) - p.y * Math.sin(angle)),
            y: object.y + object.scale * (p.x * Math.sin(angle) + p.y * Math.cos(angle)) };
    }
    function points(a,b) {
        // Evita curvas em trajetórias horizontais ou verticais simples.
        const mid = (a.x + b.x) / 2;
        return 'M'+a.x+' '+a.y+'H'+mid+'V'+b.y+'H'+b.x;
    }
    // Contornos de localização; não representam condutores nem interferem
    // com a interação. Recalculados a partir dos membros de cada quadro.
    function boardRegions(project) {
        const groups = new Map();
        const manual=(project.boards||[]).map(b=>({name:b.name,left:b.x,top:b.y,right:b.x+b.width,bottom:b.y+b.height,manual:true}));
        const manualNames=new Set(manual.map(b=>b.name));
        for (const o of project.objects) {
            const name = typeof o.board==='string' ? o.board.trim() : '';
            if (!name || o.type==='text' || manualNames.has(name)) continue;
            if (!groups.has(name)) groups.set(name,[]);
            groups.get(name).push(o);
        }
        return manual.concat([...groups.entries()].map(([name,objects])=>{
            const left=Math.min(...objects.map(o=>o.x-Math.max(48,o.label.length*3.5)*o.scale))-12;
            const top=Math.min(...objects.map(o=>o.y-45*o.scale))-30;
            const right=Math.max(left+name.length*9+28,...objects.map(o=>
                o.x+Math.max(48,o.label.length*3.5,o.rotation%180?105:48)*o.scale))+12;
            const bottom=Math.max(...objects.map(o=>o.y+75*o.scale))+12;
            return {name,left,top,right,bottom,manual:false};
        }));
    }
    function renderBoardRegions(project,opts={}) {
        return boardRegions(project).map(({name,left,top,right,bottom})=>{
            const selected=opts.selectedBoard===name;
            const geometry=' x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'" rx="5"';
            return '<g data-board="'+escape(name)+'" '+(opts.operational?'pointer-events="none" aria-hidden="true"':'class="board-outline"')+'>'+
                '<rect'+geometry+' fill="#28475e" fill-opacity=".20" stroke="'+(selected?'#70baf2':'#7896ad')+'" stroke-width="'+(selected?'3':'1.8')+'" stroke-dasharray="9 5" pointer-events="none"/>'+
                (opts.operational?'':'<rect'+geometry+' fill="none" stroke="transparent" stroke-width="14" pointer-events="stroke"/>')+
                '<text x="'+(left+12)+'" y="'+(top+21)+'" fill="#b8d2e5" stroke="none" font-family="Arial,sans-serif" font-weight="bold" font-size="16" text-anchor="start" pointer-events="'+(opts.operational?'none':'all')+'">'+escape(name)+'</text></g>';
        }).join('');
    }
    function bounds(project) {
        if (!project.objects.length && !(project.boards||[]).length) return [0,0,900,600];
        const regions=boardRegions(project);
        const x=Math.min(project.objects.length?Math.max(0,Math.min(...project.objects.map(o=>o.x))-100):Infinity,...regions.map(r=>r.left-12)),
            y=Math.min(project.objects.length?Math.max(0,Math.min(...project.objects.map(o=>o.y))-100):Infinity,...regions.map(r=>r.top-12));
        const right=Math.max(...project.objects.map(o=>o.x+160),...regions.map(r=>r.right+12));
        const bottom=Math.max(...project.objects.map(o=>o.y+120),...regions.map(r=>r.bottom+12));
        return [x,y,Math.max(360,right-x),Math.max(260,bottom-y)];
    }
    function render(project, state = {}, opts = {}) {
        const map = new Map(project.objects.map(o => [o.id,o]));
        const selected = opts.selected || [];
        const linked = new Map();
        for (const c of project.connections) for (const p of [c.from,c.to]) {
            const key=p.id+':'+p.port;
            linked.set(key,(linked.get(key)||0)+1);
        }
        const connected = (object,port) => linked.has(object.id+':'+port);
        const catalog = lib.catalog(project);
        const current = o => state[o.id+'_current'] || 0;
        const active = o => {
            if (['bc_breaker','mc_breaker','breaker'].includes(o.type)) return state[o.id+'_closed'];
            if (o.type === 'battery' || o.type === 'generator') return state[o.id+'_enabled'];
            if(o.type==='bc_gen')return state[o.id+'_energized'];
            if(['bc_bus','bc_load'].includes(o.type))return state[o.id+'_energized'];
            if(o.type==='bc_cpi')return state[o.id+'_alarm']||state[o.id+'_fault'];
            if(o.type==='mc_source')return state[o.id+'_voltage']>0;
            if (['motor','mc_motor'].includes(o.type)) return Math.abs(state[o.id+'_rpm'] || 0) > 1;
            if (o.type === 'pump') return Math.abs(state[o.id+'_rpm'] || 0) > 1;
            if (o.type === 'pipe' || o.type === 'tank') return (state[o.id+'_flow'] || 0) > .001;
            if (o.type === 'valve') return (state[o.id+'_opening'] || 0) > 0;
            if (o.type === 'lamp' || o.type === 'resistor') return Math.abs(current(o)) > 0.001;
            return null;
        };
        let html = renderBoardRegions(project,opts);
        for (const c of project.connections) {
            const a = map.get(c.from.id), b = map.get(c.to.id), domain = lib.types[a.type].ports[c.from.port].domain;
            const path = points(endpoint(a,c.from.port),endpoint(b,c.to.port));
            const color = opts.operational&&domain==='bc'?(state['wire_'+c.id+'_energized']?'#f46b63':'#56c798'):lib.domains[domain].color;
            html += '<g data-wire="'+escape(c.id)+'" class="wire"><path d="'+path+'" stroke="transparent" stroke-width="14" fill="none"/><path d="'+path+'" stroke="'+(opts.wire===c.id?'#ffffff':color)+'" stroke-width="'+(opts.wire===c.id?4:2.4)+'" fill="none" '+(domain==='signal'?'stroke-dasharray="5 4"':domain==='shaft'?'stroke-dasharray="9 4 2 4"':'')+'/></g>';
        }
        for (const o of project.objects) {
            const def = lib.types[o.type], on = active(o), id = escape(o.id);
            const color = opts.operational && on !== null ? (on ? '#f46b63' : '#56c798') : '#c4d5e4';
            const read = key => state[o.id+'_'+key];
            let drawing = icons[o.type], detail = '';
            const unit = o.type==='meter' ? catalog.find(s=>s.name===o.id+'_value')?.unit || '' : '';
            if (['breaker','bc_breaker','mc_breaker'].includes(o.type))
                drawing = breakerIcon(opts.operational ? !!read('closed') : !!o.params.closed);
            if (['bus','bc_bus','mc_bus'].includes(o.type) && opts.operational) {
                drawing = bus+(connected(o,'top')?'<path d="M0 -20V0"/>':'')+
                    (connected(o,'bottom')?'<path d="M0 0V20"/>':'')+
                    (connected(o,'top')||connected(o,'bottom')?'<circle r="3.4" fill="currentColor" stroke="none"/>':'');
            }
            if (o.type==='bc_load') drawing=loadIcons[loadVariant(o)]||board;
            if (o.type==='meter') drawing=drawing.replace('>IND<','>'+escape(meterMark(unit))+'<');
            if (def.ports.measure && (connected(o,'measure') || !opts.operational)) drawing+=signalStub;
            if (o.type==='lamp' && opts.operational && on)
                drawing='<circle r="20" fill="#e8bb58" opacity=".33" stroke="none"/>'+drawing;
            // Letras e qualificador CC permanecem horizontais se o símbolo gira.
            drawing=drawing.replaceAll('<g class="upright">','<g class="upright" transform="rotate('+(-o.rotation)+')">');
            drawing=drawing.replace('translate(-27 -12)"','translate(-27 -12) rotate('+(-o.rotation)+')"')
                .replace('translate(27 -12)"','translate(27 -12) rotate('+(-o.rotation)+')"');
            if (o.type==='text') drawing='';
            if (opts.operational) {
                if (['battery','generator'].includes(o.type)) detail = num(read('voltage'))+' V';
                if (o.type === 'breaker') detail = read('tripped')?'DISPARADO':num(read('current'))+' A';
                if(['bc_gen','mc_motor'].includes(o.type))detail=num(read('rpm'))+' rpm';
                if(o.type==='bc_breaker')detail=read('closed')?'FECHADO':'ABERTO';
                if(o.type==='bc_bus'&&o.label)detail=num(read('voltage'))+' V';
                if(o.type==='bc_load'){
                    const variant=loadVariant(o);
                    // A reserva e a interface não aparentam ser cargas
                    // quando não há potência configurada; o sinal persiste.
                    detail=o.params.power!==0||!['reserve_output','external_interface'].includes(variant)
                        ?num(read('power'))+' kW':variant==='external_interface'?'Interface externa':'';
                }
                if(o.type==='bc_cpi')detail=num(read('isolation'))+' kΩ'+(read('fault')?' · FALHA':read('alarm')?' · ALARME':'');
                if(o.type==='mc_source')detail=num(read('voltage'))+' V';
                if(o.type==='mc_breaker')detail=read('tripped')?'DISPARADO':num(read('current'))+' A';
                if (o.type === 'motor') detail = num(read('rpm'))+' rpm';
                if (o.type === 'pump') detail = num(read('rpm'))+' rpm · '+num(read('flow'))+' L/s';
                if (['pipe','tank'].includes(o.type)) detail = num(read('flow'))+' L/s';
                // Marcador móvel independente do símbolo e das conexões.
                if (['motor','pump','bc_gen','mc_motor'].includes(o.type)) {
                    drawing += '<g data-rotor="'+id+'" pointer-events="none"><path d="M0 -21 A21 21 0 0 1 15 -15" stroke-width="3.5" stroke="#e7eef6"/><circle cy="-20" r="2.3" fill="#e7eef6" stroke="none"/></g>';
                }
                if (o.type === 'valve') detail = num(read('opening'))+'% · '+num(read('flow'))+' L/s';
                if (['lamp','resistor'].includes(o.type)) detail = num(read('power'))+' W';
                if (o.type === 'meter') detail = num(read('value'))+(unit?' '+unit:'');
            }
            const sideLabel = opts.operational && (o.type==='bc_gen' || (o.type==='bc_load'&&loadVariant(o)==='external_interface'&&[0,180].includes(o.rotation)) ||
                (o.rotation % 180 !== 0 && ['breaker','bc_breaker','mc_breaker','battery','mc_source','motor','mc_motor','lamp','resistor','generator','pipe','valve'].includes(o.type)));
            const labelY = sideLabel ? -1 : o.type==='bc_load'&&loadVariant(o)==='reserve_output'?26:o.rotation % 180 ? 56 : 43;
            const labelX = sideLabel ? (o.type==='bc_load'?43:29) : 0;
            const align = sideLabel ? ' style="text-anchor:start"' : '';
            const boxWidth = o.type === 'text' ? Math.max(88,o.label.length*7) : 94;
            const captionOnly=opts.operational&&o.type==='text';
            const accessibility=captionOnly?' pointer-events="none"':' tabindex="0" role="button" aria-label="'+escape(o.label)+'"'+(opts.operational?' aria-haspopup="menu"':'');
            html += '<g data-object="'+id+'" transform="translate('+o.x+' '+o.y+') scale('+o.scale+')" class="object'+(selected.includes(o.id)?' selected':'')+'"'+accessibility+'>';
            // Uma legenda não pode bloquear o clique sobre o equipamento
            // abaixo dela. A área de manobra é transparente e independente.
            if (!captionOnly) {
                const top=o.type==='text'?-15:-39;
                const height=o.type==='text'?30:opts.operational?119:104;
                html += '<rect class="hit" x="'+(-boxWidth/2)+'" y="'+top+'" width="'+boxWidth+'" height="'+height+'" rx="5" fill="#000" fill-opacity="0" pointer-events="all"/>';
            }
            if (selected.includes(o.id)) html += '<rect x="-45" y="-37" width="90" height="87" rx="4" stroke="#55adf5" stroke-dasharray="5 3" fill="#3179b4" fill-opacity=".09" pointer-events="none"/>';
            html += '<g transform="rotate('+o.rotation+')" stroke="'+color+'" color="'+color+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">'+drawing+'</g>';
            if(o.label)html += '<text class="object-label" x="'+labelX+'" y="'+(o.type==='text'?5:labelY)+'"'+align+'>'+escape(o.label)+'</text>';
            if (detail) html += '<text class="value-label" x="'+labelX+'" y="'+(labelY+14)+'"'+align+'>'+escape(detail)+'</text>';
            if (opts.operational) {
                for (const [key,p] of Object.entries(def.ports)) {
                    if (!['dc','bc','armature'].includes(p.domain) || (linked.get(o.id+':'+key)||0)<2) continue;
                    const angle=o.rotation*Math.PI/180;
                    const x=p.x*Math.cos(angle)-p.y*Math.sin(angle),y=p.x*Math.sin(angle)+p.y*Math.cos(angle);
                    html+='<circle cx="'+x+'" cy="'+y+'" r="3.2" fill="'+color+'" stroke="none"/>';
                }
            }
            if (!opts.operational) {
                for (const [key,p] of Object.entries(def.ports)) {
                    const angle = o.rotation*Math.PI/180, x = p.x*Math.cos(angle)-p.y*Math.sin(angle), y = p.x*Math.sin(angle)+p.y*Math.cos(angle);
                    const armed = opts.port?.id === o.id && opts.port?.port === key;
                    html += '<circle class="port" data-port="'+escape(key)+'" cx="'+x+'" cy="'+y+'" r="'+(armed?7:5)+'" fill="'+lib.domains[p.domain].color+'" stroke="'+(armed?'white':'#101b28')+'" stroke-width="1.4"><title>'+escape(p.label+' · '+lib.domains[p.domain].label)+'</title></circle>';
                }
            }
            html += '</g>';
        }
        return html;
    }
    // Rotação ilustrativa com escala visual 1:30, derivada exclusivamente dos
    // RPM e do delta de tempo simulado confirmado. Interpola entre amostras;
    // nunca avança sozinha se o relógio, a comunicação ou a rotação pararem.
    function createRotorAnimator(svg) {
        let last = null, frame = null, animation = null;
        const phases = new Map(), shown = new Map();
        function paint(progress) {
            if (!animation) return;
            for (const node of svg.querySelectorAll('[data-rotor]')) {
                const id = node.dataset.rotor;
                const to = animation.to.get(id) || 0;
                const from = animation.from.get(id) || 0;
                const angle=from+(to-from)*progress;
                shown.set(id,angle);
                node.setAttribute('transform','rotate('+(angle%360)+')');
            }
        }
        function cancel() {
            if (frame !== null) root.cancelAnimationFrame(frame);
            frame = null;
        }
        function clear() {
            cancel(); last = null; animation = null; phases.clear();shown.clear();
        }
        function sync(state) {
            const now = root.performance.now(), time = Number(state.time_s);
            if (!Number.isFinite(time)) return;
            cancel();
            if (last && time < last.time) clear();
            const dt = last ? Math.max(0,time-last.time) : 0;
            const duration = last ? Math.max(20,Math.min(400,now-last.wall)) : 0;
            const from = new Map();
            for (const node of svg.querySelectorAll('[data-rotor]')) {
                const id = node.dataset.rotor, rpm = Number(state[id+'_rpm']) || 0;
                const prev = last ? Number(last.state[id+'_rpm']) || 0 : rpm;
                const angle = phases.get(id) || 0;
                // Preserva a posição quando o tempo não avança, mesmo se o
                // operador alterar instantaneamente uma grandeza da IHM.
                from.set(id,shown.get(id)??angle);
                phases.set(id,angle+Math.max(0,(prev+rpm)/2)*6*dt/30);
            }
            last = {time,wall:now,state:{...state}};
            animation = {from,to:new Map(phases)};
            if (!state.running || dt===0 || !duration) { paint(1); return; }
            function animate(at) {
                const progress = Math.max(0,Math.min(1,(at-now)/duration));
                paint(progress);
                frame = progress<1 ? root.requestAnimationFrame(animate) : null;
            }
            paint(0); frame = root.requestAnimationFrame(animate);
        }
        function freeze() { cancel(); paint(1); }
        return { sync, clear, freeze };
    }
    // Preserva foco de teclado no equipamento durante o redesenho; o menu
    // HTML não faz parte do SVG e permanece íntegro entre atualizações.
    function updateOperational(svg,project,state) {
        const active = svg.ownerDocument.activeElement;
        const id = svg.contains(active) ? active?.dataset?.object : null;
        svg.innerHTML = render(project,state,{operational:true});
        if (id) Array.from(svg.querySelectorAll('[data-object]'))
            .find(element=>element.dataset.object===id)?.focus({preventScroll:true});
    }
    root.CBTDraw = { updateOperational, render, endpoint, symbol, bounds, escape, num, createRotorAnimator, boardRegions };
})(globalThis);

/* Menu de operação compartilhado pela IHM publicada e pela prévia de testes.
 * Só envia comandos explícitos para sinais RW. Nenhuma equação é alterada.
 * O elemento de menu fica fora do SVG, que é redesenhado continuamente. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./library'));
    else root.CBTObjectMenu = factory(root.CBTLibrary);
})(globalThis, function (lib) {
    'use strict';

    function actions(object, state) {
        const definition = lib.types[object.type];
        const read = key => state[lib.signalName(object.id, key)];
        const writable = key => definition.signals[key]?.access === 'RW';
        const list = [];
        function fixed(key, label, value, disabled = false) {
            if (writable(key)) list.push({
                id: key + ':' + value, label, key: lib.signalName(object.id, key),
                value, disabled: disabled || Number(read(key)) === value
            });
        }
        function adjust(key, label) {
            if (!writable(key)) return;
            const parameter = definition.params[key];
            if (parameter) list.push({
                id: key + ':adjust', label, key: lib.signalName(object.id,key),
                edit: true, value: read(key), min: parameter.min, max: parameter.max,
                unit: parameter.unit || '', disabled: false
            });
        }

        switch (object.type) {
            case 'bc_gen':
                fixed('engine', 'Partir', 1);
                fixed('engine', 'Parar', 0);
                break;
            case 'bc_breaker':
            case 'breaker':
            case 'mc_breaker':
                fixed('closed', 'Fechar', 1, object.type === 'mc_breaker' && !!read('tripped'));
                fixed('closed', 'Abrir', 0);
                // O disjuntor genérico admite rearme pela abertura. O SIM 02,
                // de proteção retida, continua exigindo RESET do simulador.
                if (object.type === 'breaker' && read('tripped')) {
                    list.push({id:'rearm',label:'Rearmar',key:lib.signalName(object.id,'closed'),value:0,disabled:false});
                }
                if (object.type === 'mc_breaker') adjust('limit', 'Ajustar corrente de disparo…');
                break;
            case 'battery':
            case 'generator':
                fixed('enabled', 'Ligar', 1);
                fixed('enabled', 'Desligar', 0);
                break;
            case 'valve':
                fixed('opening', 'Abrir totalmente', 100);
                fixed('opening', 'Fechar', 0);
                adjust('opening', 'Ajustar abertura…');
                break;
            case 'bc_cpi':
                adjust('isolation', 'Ajustar isolamento…');
                break;
            case 'mc_source':
                adjust('voltage', 'Ajustar tensão…');
                break;
            case 'mc_motor':
                for (const [key,label] of [
                    ['R','Ajustar resistência…'],['L','Ajustar indutância…'],
                    ['K','Ajustar constante eletromecânica…'],['J','Ajustar inércia…'],
                    ['B','Ajustar atrito…'],['load','Ajustar torque resistente…']
                ]) adjust(key,label);
                break;
        }
        return list;
    }

    function attach(svg, {getProject, getState, send, available = () => true}) {
        const doc = svg.ownerDocument, win = doc.defaultView;
        const menu = doc.createElement('div');
        menu.className = 'cbt-object-menu';
        menu.setAttribute('role','group');
        menu.setAttribute('aria-label','Operação do equipamento');
        menu.hidden = true;

        const heading = doc.createElement('div');
        heading.className = 'cbt-menu-title';
        const readings = doc.createElement('div');
        readings.className = 'cbt-menu-readings';
        const buttons = doc.createElement('div');
        buttons.className = 'cbt-menu-actions';
        const note = doc.createElement('div');
        note.className = 'cbt-menu-note';
        note.setAttribute('role','status');
        menu.append(heading,readings,buttons,note);
        doc.body.append(menu);

        let selected = null, position = null, editing = null;
        let buttonMap = new Map(), layoutKey = '';
        function focusObject() {
            const object = Array.from(svg.querySelectorAll('[data-object]')).find(el => el.dataset.object === selected);
            object?.focus({preventScroll:true});
        }
        function close(restoreFocus = false) {
            if (menu.hidden) return;
            if (restoreFocus) focusObject();
            menu.hidden = true;
            selected = null;
            editing = null;
            layoutKey = '';
        }
        function place() {
            if (!position || menu.hidden) return;
            const gap = 6, rect = menu.getBoundingClientRect();
            const x = Math.max(gap,Math.min(position.x,win.innerWidth-rect.width-gap));
            const y = Math.max(gap,Math.min(position.y,win.innerHeight-rect.height-gap));
            menu.style.left = x+'px';
            menu.style.top = y+'px';
        }
        function current() {
            return getProject()?.objects.find(object => object.id === selected);
        }
        function canSend(state) {
            return !!state && available() && !state.runtime_error && !(typeof state.fault==='string' && state.fault);
        }
        function issue(action,value) {
            // Revalida contra a leitura mais recente antes de transmitir. O
            // servidor/modelo continua sendo a autoridade de intertravamento.
            const object = current(), state = getState();
            const actual = object && state && actions(object,state).find(a => a.id === action.id);
            if (!actual || actual.disabled || !canSend(state)) return update();
            close(true);
            send(actual.key,value);
        }
        function editor(action) {
            editing = action.id;
            buttons.replaceChildren();
            const form = doc.createElement('form');
            form.className = 'cbt-menu-form';
            const label = doc.createElement('label');
            const input = doc.createElement('input');
            input.type = 'number';
            input.min = action.min;
            input.max = action.max;
            input.step = 'any';
            input.required = true;
            input.value = Number.isFinite(action.value) ? action.value : '';
            label.textContent = action.label.replace(/…$/, '')+(action.unit?' ('+action.unit+')':'');
            label.append(input);
            const help = doc.createElement('small');
            help.textContent = 'Faixa: '+action.min+' a '+action.max+(action.unit?' '+action.unit:'');
            const footer = doc.createElement('div');
            const cancel = doc.createElement('button'), apply = doc.createElement('button');
            cancel.type = 'button'; cancel.textContent = 'Voltar';
            apply.type = 'submit'; apply.textContent = 'Aplicar';
            cancel.addEventListener('click',()=>{editing=null;layoutKey='';update();buttons.querySelector('button:not(:disabled)')?.focus();});
            form.addEventListener('submit',event=>{
                event.preventDefault();
                if (form.reportValidity() && Number.isFinite(input.valueAsNumber)) issue(action,input.valueAsNumber);
            });
            footer.append(cancel,apply);
            form.append(label,help,footer);
            buttons.append(form);
            place();
            input.focus(); input.select();
        }
        function update() {
            if (menu.hidden) return;
            const object = current(), state = getState();
            if (!object || !state) {close();return;}
            const definition = lib.types[object.type];
            const list = actions(object,state);
            const ready = canSend(state);
            heading.textContent = (object.label || object.id)+' · '+definition.name;
            if(object.board?.trim()) heading.textContent += ' · Quadro: '+object.board.trim();
            const pairs = Object.entries(definition.signals).slice(0,8).map(([key,signal])=>{
                const value=state[lib.signalName(object.id,key)];
                if (value === undefined) return null;
                const text = typeof value === 'number' ? Number(value.toFixed(3)).toLocaleString('pt-BR') : String(value);
                return signal.label+': '+text+(signal.unit?' '+signal.unit:'');
            }).filter(Boolean);
            readings.textContent = pairs.join(' • ');
            readings.hidden = pairs.length===0;
            if (!ready) note.textContent = 'Comandos indisponíveis no momento.';
            else if (object.type === 'mc_breaker' && state[lib.signalName(object.id,'tripped')])
                note.textContent = 'Proteção atuada. Reinicie a simulação para rearmar.';
            else if (!list.length)
                note.textContent = 'Somente indicação. Acionamento pelo circuito conectado.';
            else note.textContent = '';
            note.hidden = !note.textContent;

            // Não reconstrói os controles durante a leitura de telemetria;
            // isso preserva foco, cursor e edição numérica durante a execução.
            if (editing) {
                const form = buttons.querySelector('form');
                if (form) form.querySelector('[type=submit]').disabled = !ready;
                return;
            }
            const key = list.map(action=>action.id).join('|');
            if (layoutKey !== key || !buttons.children.length) {
                buttons.replaceChildren();
                buttonMap = new Map();
                for (const action of list) {
                    const button = doc.createElement('button');
                    button.type='button';button.textContent=action.label;
                    button.dataset.action=action.id;
                    button.addEventListener('click',()=>{
                        const latest=getState(), target=current();
                        const fresh=latest&&target&&actions(target,latest).find(a=>a.id===action.id);
                        if (!fresh || fresh.disabled || !canSend(latest)) return update();
                        if (fresh.edit) editor(fresh);
                        else issue(fresh,fresh.value);
                    });
                    buttons.append(button);
                    buttonMap.set(action.id,button);
                }
                layoutKey=key;
            }
            for (const action of list) buttonMap.get(action.id).disabled = !ready || action.disabled;
            buttons.hidden = !list.length;
            place();
        }
        function open(object, x, y) {
            if (!getState()) return;
            close();
            selected=object.dataset.object;
            position={x,y};
            menu.hidden=false;
            update();
            const target=buttons.querySelector('button:not(:disabled)');
            if (target) target.focus({preventScroll:true});
            else {menu.tabIndex=-1;menu.focus({preventScroll:true});}
        }
        svg.addEventListener('contextmenu',event=>{
            const object=event.target.closest('[data-object]');
            if (!object) {close();return;}
            event.preventDefault();
            open(object,event.clientX,event.clientY);
        });
        // Alternativa acessível: a tecla de menu, Shift+F10, Enter e espaço
        // apenas ABREM o menu, jamais acionam diretamente um equipamento.
        svg.addEventListener('keydown',event=>{
            if (!['ContextMenu','Enter',' '].includes(event.key) && !(event.shiftKey && event.key==='F10')) return;
            const object=event.target.closest('[data-object]');
            if (!object) return;
            event.preventDefault();
            const rect=object.getBoundingClientRect();
            open(object,rect.left+rect.width/2,rect.top+rect.height/2);
        });
        doc.addEventListener('pointerdown',event=>{
            if (!menu.hidden && !menu.contains(event.target)) close();
        },true);
        doc.addEventListener('keydown',event=>{
            if (menu.hidden) return;
            if (event.key==='Escape') {event.preventDefault();close(true);return;}
            if (!menu.contains(event.target) || editing || !['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
            const items=Array.from(buttons.querySelectorAll('button:not(:disabled)'));
            if (!items.length) return;
            event.preventDefault();
            const i=items.indexOf(doc.activeElement);
            const next=event.key==='Home'?0:event.key==='End'?items.length-1:
                (i+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
            items[next].focus();
        });
        win.addEventListener('resize',()=>{if(!menu.hidden)place();});
        doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
        return {close,update};
    }
    return {actions,attach};
});

/* Controle de visualização sem efeito sobre a topologia ou o relógio.
 * A mesma implementação é utilizada na operação e nos testes do projeto. */
(function (root) {
    'use strict';

    function attach(svg, {minus, plus, level, fit}) {
        let base = [0,0,900,600], view = base.slice(), scale = 1, drag = null;
        const MIN = .5, MAX = 4, STEP = 1.25;

        function render() {
            svg.setAttribute('viewBox',view.join(' '));
            minus.disabled = scale <= MIN + 1e-6;
            plus.disabled = scale >= MAX - 1e-6;
            if (level) level.textContent = Math.round(scale * 100)+'%';
        }
        function zoom(factor) {
            const next = Math.max(MIN,Math.min(MAX,scale*factor));
            const cx = view[0]+view[2]/2, cy = view[1]+view[3]/2;
            scale = next;
            const width = base[2]/scale, height = base[3]/scale;
            view = [cx-width/2,cy-height/2,width,height];
            render();
        }
        function reset(bounds = base) {
            base = bounds.slice();
            scale = 1;
            view = base.slice();
            drag = null;
            render();
        }
        minus.addEventListener('click',()=>zoom(1/STEP));
        plus.addEventListener('click',()=>zoom(STEP));
        fit?.addEventListener('click',()=>reset());

        // O botão esquerdo permite deslocar a imagem ampliada, sem enviar
        // nenhum comando ao simulador. O botão direito continua reservado
        // exclusivamente à abertura do menu de operação.
        svg.addEventListener('pointerdown',event=>{
            if (event.button !== 0 || !event.isPrimary) return;
            const matrix = svg.getScreenCTM();
            if (!matrix || !matrix.a || !matrix.d) return;
            drag = {id:event.pointerId,x:event.clientX,y:event.clientY,
                start:view.slice(),sx:matrix.a,sy:matrix.d,moved:false};
        });
        svg.addEventListener('pointermove',event=>{
            if (!drag || drag.id !== event.pointerId) return;
            if (!(event.buttons & 1)) {end(event);return;}
            const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
            if (!drag.moved && Math.hypot(dx,dy)<4) return;
            if (!drag.moved) {
                drag.moved=true;
                svg.setPointerCapture(event.pointerId);
                svg.classList.add('cbt-panning');
            }
            const width=drag.start[2], height=drag.start[3];
            // Mantém o centro da vista dentro da região original, permitindo
            // deslocamento sem perder completamente o diagrama.
            const cx=Math.max(base[0],Math.min(base[0]+base[2],drag.start[0]+width/2-dx/drag.sx));
            const cy=Math.max(base[1],Math.min(base[1]+base[3],drag.start[1]+height/2-dy/drag.sy));
            view=[cx-width/2,cy-height/2,width,height];
            render();
        });
        function end(event) {
            if (!drag || drag.id !== event.pointerId) return;
            if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
            drag=null;
            svg.classList.remove('cbt-panning');
        }
        svg.addEventListener('pointerup',end);
        svg.addEventListener('pointercancel',end);
        svg.addEventListener('lostpointercapture',end);
        return {reset,zoom};
    }
    root.CBTViewport = {attach};
})(globalThis);

const CBT_PROJECT = {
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
/* IHM publicada: controla somente a API do runtime, sem equações no navegador. */
(function () {
    'use strict';
    const project = CBT_PROJECT, svg = document.getElementById('diagram');
    const params = new URLSearchParams(location.search);
    const animator = CBTDraw.createRotorAnimator(svg);
    let state = null, reading = null, busy = false;
    const profileMetrics=document.getElementById('profileMetrics'), inputPanel=document.getElementById('profileInputs');
    if (inputPanel) {
        // Os parâmetros dos equipamentos estão em seus menus contextuais.
        const b = document.createElement('button');
        b.textContent = 'Ritmo (×)';
        b.onclick = () => {
            if (!state) return;
            const v = prompt('Ritmo (×)',String(state.speed ?? ''));
            if (v !== null && v.trim()) command('speed/'+Number(v));
        };
        inputPanel.append(b);
    }
    const objectMenu = CBTObjectMenu.attach(svg,{
        getProject:()=>project,
        getState:()=>state,
        available:()=>!busy,
        send:(key,value)=>command(key+'/'+value)
    });
    const viewport = CBTViewport.attach(svg,{
        minus:document.getElementById('zoomOut'),
        plus:document.getElementById('zoomIn'),
        level:document.getElementById('zoomLevel')
    });
    viewport.reset(CBTDraw.bounds(project));
    if (params.get('embedded') === '1' || params.get('engineering') === '1') {
        document.getElementById('simulationControls').hidden = true;
    }

    function render(next) {
        state = next;
        CBTDraw.updateOperational(svg,project,state);
        objectMenu.update();
        animator.sync(state);
        document.getElementById('status').textContent = (state.running?'EM EXECUÇÃO':'PAUSADO')+' · '+Number(state.time_s || 0).toFixed(1)+' s';
        if (state.runtime_error || state.fault) document.getElementById('message').textContent = state.runtime_error || (project.profile==='motorcc'?'Proteção de corrente atuada. Reinicie para rearmar.':'Falha: '+state.fault);
        if(profileMetrics) {
            const metrics=project.profile==='bc'?[['DG1','rpm','rpm'],['DG2','dg2_rpm','rpm'],['DGE','dge_rpm','rpm'],['Barramento','voltage','V'],['Carga','power','kW']]:[['Corrente','current','A'],['Rotação','rpm','rpm'],['Torque','torque','N·m'],['FCEM','emf','V']];
            profileMetrics.textContent=metrics.map(([l,k,u])=>l+': '+CBTDraw.num(state[k])+' '+u).join('   ·   ');
        }
        for (const b of document.querySelectorAll('[data-cmd^="mode/"]')) {
            b.setAttribute('aria-pressed',String(b.dataset.cmd === 'mode/'+state.mode));
        }
    }
    async function command(cmd) {
        if (busy || !state) return;
        busy = true;
        objectMenu.update();
        reading?.abort(); // Evita apresentar uma leitura antiga após a manobra.
        try {
            const r = await fetch('api/control/'+cmd,{method:'POST',signal:AbortSignal.timeout(4000)});
            const j = await r.json();
            if (!r.ok) throw Error(j.error || 'Comando recusado');
            document.getElementById('message').textContent = '';
            render(j);
        } catch(e) {
            document.getElementById('message').textContent = e.message;
        } finally {
            busy = false;
            objectMenu.update();
            refresh();
        }
    }
    for (const b of document.querySelectorAll('[data-cmd]')) b.onclick=()=>command(b.dataset.cmd);
    async function refresh() {
        if (reading || busy) return;
        const controller = new AbortController();
        reading = controller;
        try {
            const r = await fetch('api/state',{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(3000)])});
            if (!r.ok) throw Error('Offline');
            const next = await r.json();
            if (!controller.signal.aborted) render(next);
        } catch(e) {
            if (!controller.signal.aborted) {
                state = null; objectMenu.close(); animator.freeze();
                document.getElementById('status').textContent='OFFLINE';
            }
        } finally {
            if (reading === controller) reading = null;
        }
    }
    refresh();
    setInterval(refresh,350);
})();
