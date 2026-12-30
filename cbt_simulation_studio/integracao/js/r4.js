// Mantém ações globais fora da área recriada pela navegação.
for (const [key, symbol, title] of [['register','＋','Registrar simulador'],['runAll','▶','Rodar todos'],['stopAll','■','Parar todos']]) {
    const button = $(key);
    button.textContent = symbol;
    button.title = title;
    button.setAttribute('aria-label', title);
    $('globalActions').append(button);
}
async function renameSimulator(i) {
    const free = Array.from({length:10}, (_,k)=>k+2).filter(n=>!cfg.some(c=>c.id===n));
    const next = Number(prompt('Novo ID (disponíveis no cadastro: '+free.join(', ')+')',free[0]||''));
    if (!Number.isInteger(next) || next < 2 || next > 11 || i === 1 || cfg.some(c => c.id === next)) return alert('ID inválido ou reservado.');
    if (!confirm(`Renumerar SIM ${i} para SIM ${next}?`)) return;
    try { const d = await api('registry','POST',{action:'rename',id:i,next}); cfg=d.simulators;links=d.connections;refreshRegistry();openTab('overview');persist();render(); } catch(e) {alert(e.message);}
}
