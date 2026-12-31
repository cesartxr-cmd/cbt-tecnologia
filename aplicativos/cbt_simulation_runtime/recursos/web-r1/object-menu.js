/* Menu de operação compartilhado pela IHM publicada e pela prévia de testes.
 * Só envia comandos explícitos para sinais RW. Nenhuma equação é alterada.
 * O elemento de menu fica fora do SVG, que é redesenhado continuamente. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./library'));
    else root.CBTObjectMenu = factory(root.CBTLibrary);
})(globalThis, function (lib) {
    'use strict';

    function actions(object, state) {
        const definition = lib.types[object.type];
        const read = key => state[lib.signalName(object.id, key)];
        const writable = key => definition.signals[key]?.access === 'RW';
        const list = [];
        function fixed(key, label, value, disabled = false) {
            if (writable(key)) list.push({
                id: key + ':' + value, label, key: lib.signalName(object.id, key),
                value, disabled: disabled || Number(read(key)) === value
            });
        }
        function adjust(key, label) {
            if (!writable(key)) return;
            const parameter = definition.params[key];
            if (parameter) list.push({
                id: key + ':adjust', label, key: lib.signalName(object.id,key),
                edit: true, value: read(key), min: parameter.min, max: parameter.max,
                unit: parameter.unit || '', disabled: false
            });
        }

        switch (object.type) {
            case 'bc_gen':
                fixed('engine', 'Partir', 1);
                fixed('engine', 'Parar', 0);
                break;
            case 'bc_breaker':
            case 'breaker':
            case 'mc_breaker':
                fixed('closed', 'Fechar', 1, object.type === 'mc_breaker' && !!read('tripped'));
                fixed('closed', 'Abrir', 0);
                // O disjuntor genérico admite rearme pela abertura. O SIM 02,
                // de proteção retida, continua exigindo RESET do simulador.
                if (object.type === 'breaker' && read('tripped')) {
                    list.push({id:'rearm',label:'Rearmar',key:lib.signalName(object.id,'closed'),value:0,disabled:false});
                }
                if (object.type === 'mc_breaker') adjust('limit', 'Ajustar corrente de disparo…');
                break;
            case 'battery':
            case 'generator':
                fixed('enabled', 'Ligar', 1);
                fixed('enabled', 'Desligar', 0);
                break;
            case 'valve':
                fixed('opening', 'Abrir totalmente', 100);
                fixed('opening', 'Fechar', 0);
                adjust('opening', 'Ajustar abertura…');
                break;
            case 'bc_cpi':
                adjust('isolation', 'Ajustar isolamento…');
                break;
            case 'mc_source':
                adjust('voltage', 'Ajustar tensão…');
                break;
            case 'mc_motor':
                for (const [key,label] of [
                    ['R','Ajustar resistência…'],['L','Ajustar indutância…'],
                    ['K','Ajustar constante eletromecânica…'],['J','Ajustar inércia…'],
                    ['B','Ajustar atrito…'],['load','Ajustar torque resistente…']
                ]) adjust(key,label);
                break;
        }
        return list;
    }

    function attach(svg, {getProject, getState, send, available = () => true}) {
        const doc = svg.ownerDocument, win = doc.defaultView;
        const menu = doc.createElement('div');
        menu.className = 'cbt-object-menu';
        menu.setAttribute('role','group');
        menu.setAttribute('aria-label','Operação do equipamento');
        menu.hidden = true;

        const heading = doc.createElement('div');
        heading.className = 'cbt-menu-title';
        const readings = doc.createElement('div');
        readings.className = 'cbt-menu-readings';
        const buttons = doc.createElement('div');
        buttons.className = 'cbt-menu-actions';
        const note = doc.createElement('div');
        note.className = 'cbt-menu-note';
        note.setAttribute('role','status');
        menu.append(heading,readings,buttons,note);
        doc.body.append(menu);

        let selected = null, position = null, editing = null;
        let buttonMap = new Map(), layoutKey = '';
        function focusObject() {
            const object = Array.from(svg.querySelectorAll('[data-object]')).find(el => el.dataset.object === selected);
            object?.focus({preventScroll:true});
        }
        function close(restoreFocus = false) {
            if (menu.hidden) return;
            if (restoreFocus) focusObject();
            menu.hidden = true;
            selected = null;
            editing = null;
            layoutKey = '';
        }
        function place() {
            if (!position || menu.hidden) return;
            const gap = 6, rect = menu.getBoundingClientRect();
            const x = Math.max(gap,Math.min(position.x,win.innerWidth-rect.width-gap));
            const y = Math.max(gap,Math.min(position.y,win.innerHeight-rect.height-gap));
            menu.style.left = x+'px';
            menu.style.top = y+'px';
        }
        function current() {
            return getProject()?.objects.find(object => object.id === selected);
        }
        function canSend(state) {
            return !!state && available() && !state.runtime_error && !(typeof state.fault==='string' && state.fault);
        }
        function issue(action,value) {
            // Revalida contra a leitura mais recente antes de transmitir. O
            // servidor/modelo continua sendo a autoridade de intertravamento.
            const object = current(), state = getState();
            const actual = object && state && actions(object,state).find(a => a.id === action.id);
            if (!actual || actual.disabled || !canSend(state)) return update();
            close(true);
            send(actual.key,value);
        }
        function editor(action) {
            editing = action.id;
            buttons.replaceChildren();
            const form = doc.createElement('form');
            form.className = 'cbt-menu-form';
            const label = doc.createElement('label');
            const input = doc.createElement('input');
            input.type = 'number';
            input.min = action.min;
            input.max = action.max;
            input.step = 'any';
            input.required = true;
            input.value = Number.isFinite(action.value) ? action.value : '';
            label.textContent = action.label.replace(/…$/, '')+(action.unit?' ('+action.unit+')':'');
            label.append(input);
            const help = doc.createElement('small');
            help.textContent = 'Faixa: '+action.min+' a '+action.max+(action.unit?' '+action.unit:'');
            const footer = doc.createElement('div');
            const cancel = doc.createElement('button'), apply = doc.createElement('button');
            cancel.type = 'button'; cancel.textContent = 'Voltar';
            apply.type = 'submit'; apply.textContent = 'Aplicar';
            cancel.addEventListener('click',()=>{editing=null;layoutKey='';update();buttons.querySelector('button:not(:disabled)')?.focus();});
            form.addEventListener('submit',event=>{
                event.preventDefault();
                if (form.reportValidity() && Number.isFinite(input.valueAsNumber)) issue(action,input.valueAsNumber);
            });
            footer.append(cancel,apply);
            form.append(label,help,footer);
            buttons.append(form);
            place();
            input.focus(); input.select();
        }
        function update() {
            if (menu.hidden) return;
            const object = current(), state = getState();
            if (!object || !state) {close();return;}
            const definition = lib.types[object.type];
            const list = actions(object,state);
            const ready = canSend(state);
            heading.textContent = (object.label || object.id)+' · '+definition.name;
            if(object.board?.trim()) heading.textContent += ' · Quadro: '+object.board.trim();
            const pairs = Object.entries(definition.signals).slice(0,8).map(([key,signal])=>{
                const value=state[lib.signalName(object.id,key)];
                if (value === undefined) return null;
                const text = typeof value === 'number' ? Number(value.toFixed(3)).toLocaleString('pt-BR') : String(value);
                return signal.label+': '+text+(signal.unit?' '+signal.unit:'');
            }).filter(Boolean);
            readings.textContent = pairs.join(' • ');
            readings.hidden = pairs.length===0;
            if (!ready) note.textContent = 'Comandos indisponíveis no momento.';
            else if (object.type === 'mc_breaker' && state[lib.signalName(object.id,'tripped')])
                note.textContent = 'Proteção atuada. Reinicie a simulação para rearmar.';
            else if (!list.length)
                note.textContent = 'Somente indicação. Acionamento pelo circuito conectado.';
            else note.textContent = '';
            note.hidden = !note.textContent;

            // Não reconstrói os controles durante a leitura de telemetria;
            // isso preserva foco, cursor e edição numérica durante a execução.
            if (editing) {
                const form = buttons.querySelector('form');
                if (form) form.querySelector('[type=submit]').disabled = !ready;
                return;
            }
            const key = list.map(action=>action.id).join('|');
            if (layoutKey !== key || !buttons.children.length) {
                buttons.replaceChildren();
                buttonMap = new Map();
                for (const action of list) {
                    const button = doc.createElement('button');
                    button.type='button';button.textContent=action.label;
                    button.dataset.action=action.id;
                    button.addEventListener('click',()=>{
                        const latest=getState(), target=current();
                        const fresh=latest&&target&&actions(target,latest).find(a=>a.id===action.id);
                        if (!fresh || fresh.disabled || !canSend(latest)) return update();
                        if (fresh.edit) editor(fresh);
                        else issue(fresh,fresh.value);
                    });
                    buttons.append(button);
                    buttonMap.set(action.id,button);
                }
                layoutKey=key;
            }
            for (const action of list) buttonMap.get(action.id).disabled = !ready || action.disabled;
            buttons.hidden = !list.length;
            place();
        }
        function open(object, x, y) {
            if (!getState()) return;
            close();
            selected=object.dataset.object;
            position={x,y};
            menu.hidden=false;
            update();
            const target=buttons.querySelector('button:not(:disabled)');
            if (target) target.focus({preventScroll:true});
            else {menu.tabIndex=-1;menu.focus({preventScroll:true});}
        }
        svg.addEventListener('contextmenu',event=>{
            const object=event.target.closest('[data-object]');
            if (!object) {close();return;}
            event.preventDefault();
            open(object,event.clientX,event.clientY);
        });
        // Alternativa acessível: a tecla de menu, Shift+F10, Enter e espaço
        // apenas ABREM o menu, jamais acionam diretamente um equipamento.
        svg.addEventListener('keydown',event=>{
            if (!['ContextMenu','Enter',' '].includes(event.key) && !(event.shiftKey && event.key==='F10')) return;
            const object=event.target.closest('[data-object]');
            if (!object) return;
            event.preventDefault();
            const rect=object.getBoundingClientRect();
            open(object,rect.left+rect.width/2,rect.top+rect.height/2);
        });
        doc.addEventListener('pointerdown',event=>{
            if (!menu.hidden && !menu.contains(event.target)) close();
        },true);
        doc.addEventListener('keydown',event=>{
            if (menu.hidden) return;
            if (event.key==='Escape') {event.preventDefault();close(true);return;}
            if (!menu.contains(event.target) || editing || !['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
            const items=Array.from(buttons.querySelectorAll('button:not(:disabled)'));
            if (!items.length) return;
            event.preventDefault();
            const i=items.indexOf(doc.activeElement);
            const next=event.key==='Home'?0:event.key==='End'?items.length-1:
                (i+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;
            items[next].focus();
        });
        win.addEventListener('resize',()=>{if(!menu.hidden)place();});
        doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
        return {close,update};
    }
    return {actions,attach};
});
