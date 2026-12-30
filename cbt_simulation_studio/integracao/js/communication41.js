// Painel independente da navegação e dos controles existentes.
(() => {
    const button = document.createElement('button');
    button.textContent = 'COMUNICAÇÃO';
    document.querySelector('header').append(button);
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'background:#192c3e;color:#e5edf5;border:1px solid #52657b;border-radius:6px;width:min(580px,94vw);padding:20px';
    dialog.innerHTML = `<h2>Comunicação</h2>
        <label>Simulador <select id="commSim"></select></label>
        <p>Modelo matemático independente: model.js / runtime.js</p>
        <p>Transporte virtual JSON para IHM, Switch e IPMS.</p>
        <label><input type="checkbox" id="commEnabled"> TCP Socket físico (somente gateway local)</label>
        <label>Porta TCP <input type="number" id="commPort" min="1024" max="65535"></label>
        <p>Modbus TCP, RS-422 e RS-485: futuras expansões.</p>
        <p id="commStatus" role="status"></p>
        <button id="commSave">Aplicar</button> <button id="commRefresh">Consultar</button> <button id="commClose">Fechar</button>`;
    document.body.append(dialog);
    const el = id => dialog.querySelector('#'+id);
    async function request(save) {
        el('commSave').disabled = true;
        el('commSim').disabled = true;
        el('commRefresh').disabled = true;
        if (!el('commSim').value) {
            el('commStatus').textContent = 'Nenhum simulador cadastrado.';
            el('commSim').disabled = false;
            el('commRefresh').disabled = false;
            return;
        }
        try {
            const options = {headers:{'X-CBT-Local':'1','Content-Type':'application/json'}};
            if (save) Object.assign(options,{method:'POST',body:JSON.stringify({enabled:el('commEnabled').checked,port:Number(el('commPort').value)})});
            const r = await fetch('/api/communication/'+el('commSim').value,options);
            const data = await r.json();
            if (!r.ok) throw Error(data.error);
            el('commEnabled').checked = data.enabled;
            el('commPort').value = data.port;
            el('commStatus').textContent = data.error || (data.active ? 'TCP ONLINE — 127.0.0.1:'+data.active : 'TCP físico indisponível nesta edição; use gateway local.');
            el('commSave').disabled = true;
        } catch(e) { el('commStatus').textContent = 'Inicie o simulador ou verifique a configuração: '+e.message; }
        finally { el('commSim').disabled = false; el('commRefresh').disabled = false; }
    }
    // O cadastro, não uma lista fixa de exemplos, define os simuladores.
    button.onclick = async () => {
        el('commSave').disabled = true;
        el('commRefresh').disabled = true;
        el('commSim').disabled = true;
        el('commStatus').textContent = 'Consultando cadastro...';
        dialog.showModal();
        try {
            const response = await fetch('/api/config',{cache:'no-store',signal:AbortSignal.timeout(3000)});
            if(!response.ok)throw Error('Cadastro indisponível');
            const data = await response.json();
            el('commSim').replaceChildren(...data.simulators.map(s=>new Option(
                'SIM '+String(s.id).padStart(2,'0')+' — '+s.name, String(s.id)
            )));
            if(data.simulators.some(s=>Number(s.id)===Number(selected)))el('commSim').value=String(selected);
            await request(false);
        } catch(error) {
            el('commSim').replaceChildren();
            el('commStatus').textContent=error.message;
            el('commSim').disabled=false;
            el('commRefresh').disabled=false;
        }
    };
    el('commSim').onchange = () => request(false);
    el('commRefresh').onclick = () => request(false);
    el('commSave').onclick = () => request(true);
    el('commClose').onclick = () => dialog.close();
})();
