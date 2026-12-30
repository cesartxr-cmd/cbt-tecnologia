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
