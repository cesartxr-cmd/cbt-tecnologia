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
