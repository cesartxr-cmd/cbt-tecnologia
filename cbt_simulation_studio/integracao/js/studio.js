// Integração dos simuladores publicados: IHM em origem própria, sem reescrever URLs.
const studioPanel = document.getElementById('studioPanel');
let studioBusy = false;
async function importStudio() {
    if (studioBusy) return;
    const target = selected;
    studioBusy = true;
    try {
        await api('select-manifest', 'POST', {});
        let result;
        do {
            await new Promise(resolve => setTimeout(resolve, 500));
            result = await api('select-exe-status');
        } while (result.state === 'pending');
        if (result.error) throw Error(result.error);
        if (!result.path) return;
        if (!confirm(`Importar pacote para SIM ${target}?`)) return;
        const data = await api('import-studio', 'POST', {id: target, path: result.path});
        cfg = data.simulators;
        links = data.connections || [];
        persist();
        renderDetail();
        render();
        log('Pacote Studio importado');
    } catch (error) {
        alert(error.message);
    } finally {
        studioBusy = false;
    }
}
function refreshStudio() {
    const c = cfg.find(c => c.id === selected);
    if (!c) return;
    studioPanel.hidden = selected === 1;
    if (selected === 1) return;
    const online = Boolean(states[selected]?.online);
    document.getElementById('studioStatus').textContent = online ? 'ONLINE' : 'OFFLINE';
    const frame = document.getElementById('studioFrame');
    const url = online ? `http://127.0.0.1:${c.port}/` : 'about:blank';
    if (frame.getAttribute('src') !== url) frame.src = url;
    frame.hidden = !online;
    document.getElementById('studioSignals').textContent = JSON.stringify(c.signals || [], null, 2);
}
document.getElementById('importStudio').onclick = importStudio;
const originalDetail = renderDetail;
renderDetail = function () {
    originalDetail();
    refreshStudio();
};
// A atualização periódica da IHM é coordenada pela barra comum.

// Importação dedicada ao SIM01, mantendo o proxy /bc/.
const importBC = document.createElement('button');
importBC.textContent = 'IMPORTAR SIM01 JS';
importBC.onclick = importStudio;
document.getElementById('toggleConfig').after(importBC);
