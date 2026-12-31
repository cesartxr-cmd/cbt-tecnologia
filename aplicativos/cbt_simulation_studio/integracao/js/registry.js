// Cadastro persistente; excluir não apaga arquivos nem executáveis.
async function commitRegistry(entries, connections) {
    await api('config', 'POST', {simulators: entries, connections});
    cfg = entries;
    links = connections;
    refreshRegistry();
    openTab('overview');
    persist();
    render();
}
$('register').onclick = async () => {
    const name = prompt('Nome do novo simulador:');
    if (!name?.trim() || !confirm("Registrar " + name + "?")) return;
    // SIM01 permanece reservado ao BC; novos IDs não dependem da posição na lista.
    const free = Array.from({length: 10}, (_, i) => i + 2).filter(i => !cfg.some(c => c.id === i));
    const next = Number(prompt('ID disponível: ' + free.join(', '), free[0] || ''));
    if (!free.includes(next)) return alert('ID indisponível');
    try {
        await commitRegistry([...cfg, {id: next, name: name.trim(), exe: '', args: [], port: 0, enabled: false}], links);
        openTab('sim' + next);
        if(window.openConfig32) window.openConfig32();
    } catch (e) { alert(e.message); }
};
async function removeSimulator(i) {
    if (states[i]?.running || states[i]?.online) return alert('Pare o simulador antes de excluir.');
    if (!confirm('Excluir cadastro e conexões? Os arquivos serão preservados.')) return;
    try {
        const d = await api('registry','POST',{action:'delete',id:i}); cfg=d.simulators;links=d.connections;refreshRegistry();openTab('overview');persist();render();
    } catch (e) { alert(e.message); }
}
