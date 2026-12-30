// Preferência local de densidade: não altera configurações dos simuladores.
(() => {
    'use strict';
    const control = document.getElementById('density');
    const key = 'framework.visual.density';
    const allowed = ['compact', 'normal', 'large'];
    let mode = 'compact';
    try {
        const saved = localStorage.getItem(key);
        if (allowed.includes(saved)) mode = saved;
    } catch (_) { /* Armazenamento indisponível: usar padrão. */ }
    function apply(value) {
        document.documentElement.dataset.density = value;
        control.value = value;
    }
    apply(mode);
    control.addEventListener('change', () => {
        apply(control.value);
        try {
            localStorage.setItem(key, control.value);
        } catch (_) { /* A preferência continua válida nesta sessão. */ }
    });
})();
