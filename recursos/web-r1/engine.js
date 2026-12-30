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
