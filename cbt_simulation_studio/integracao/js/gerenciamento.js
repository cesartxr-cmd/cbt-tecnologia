// Localiza executáveis nas versões irmãs; a escolha permanece com o usuário.
$('locateExe').onclick = async () => {
    const target = selected;
    try {
        const result = await api('locate', 'POST', {id: target});
        if (!result.paths.length) {
            alert('Node não localizado. O gerenciador usa o Node que iniciou o portal; confira o arquivo principal JavaScript.');
            return;
        }
        const choice = prompt(result.paths.map((p, i) => `${i + 1}: ${p}`).join('\n') + '\nInforme o número do executável:');
        const path = result.paths[Number(choice) - 1];
        if (path && selected === target) {
            $('exe').value = path;
            $('enabled').checked = true;
            alert('Executável selecionado. Clique SALVAR CONFIGURAÇÃO.');
        }
    } catch (error) {
        alert(error.message);
    }
};
// Importação persistente de uma configuração anterior, com resolução de caminhos.
const migrationButton = document.createElement('button');
migrationButton.textContent = 'MIGRAR CONFIGURAÇÃO ANTERIOR';
$('import').after(migrationButton);
migrationButton.onclick = async () => {
    const path = prompt('Caminho completo do config.json da versão anterior:');
    if (!path || !confirm('Substituir a configuração atual?')) return;
    try {
        const data = await api('migrate', 'POST', {path});
        cfg = data.simulators;
        links = data.connections || [];
        refreshRegistry();
        openTab('overview');
        persist();
        render();
        log('Configuração anterior migrada');
    } catch (error) {
        alert(error.message);
    }
};
