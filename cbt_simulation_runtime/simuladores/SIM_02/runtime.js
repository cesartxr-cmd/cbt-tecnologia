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
