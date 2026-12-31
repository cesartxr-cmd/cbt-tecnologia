'use strict';

// Runtime dos projetos visuais R1. O processo possui um único relógio para
// todos os equipamentos; energizar/desenergizar um componente nunca para o
// relógio e, portanto, não interrompe a partida nem a desaceleração física.
function createRuntime(model) {
    const dt = 0.1;
    const maxSamples = 600;
    let ticks = 0;
    let running = true; // Inicia o modelo junto com o processo operacional.
    let autoStart = false;
    let mode = 'local';
    let fault = '';
    let samples = [];

    function state() {
        return {
            ...model.state(),
            time_s: ticks * dt,
            simulation: running,
            running,
            mode,
            fault
        };
    }

    function tick() {
        if (!running) return;
        try {
            model.step(dt);
            ticks++;
            samples.push(state());
            if (samples.length > maxSamples) samples.shift();
        } catch (error) {
            // Uma falha do modelo não deve derrubar o servidor HTTP/TCP.
            running = false;
            autoStart = false;
            fault = error.message;
            console.error('Falha na simulação:', fault);
        }
    }

    function history() {
        return samples.map(sample => ({ ...sample }));
    }

    function control(command, remote = false) {
        const [key, value = ''] = command.split('/');
        if (key === 'mode' && ['local', 'remote'].includes(value)) {
            mode = value;
            return state();
        }
        if ((remote ? 'remote' : 'local') !== mode) {
            const error = Error('Origem bloqueada pelo modo Local/Remoto');
            error.status = 403;
            throw error;
        }

        if (key === 'start') {
            if (fault) throw Error('Reinicie o modelo após a falha: ' + fault);
            running = true;
            autoStart = false;
        } else if (key === 'pause' || key === 'stop') {
            running = false;
            autoStart = false; // Pausa explícita é respeitada.
        } else if (key === 'reset') {
            running = false;
            ticks = 0;
            samples = [];
            model.reset();
            fault = '';
            autoStart = true; // A próxima manobra válida volta a executar.
        } else {
            if (fault) throw Error('Reinicie o modelo após a falha: ' + fault);
            if (!value.trim()) throw Error('Informe o valor do sinal');
            model.set(key, Number(value)); // Só retoma após aceitação do modelo.
            if (autoStart) {
                running = true;
                autoStart = false;
            }
        }
        return state();
    }

    return { state, tick, history, control, dt };
}

window.CBTVisualRuntime=createRuntime;
