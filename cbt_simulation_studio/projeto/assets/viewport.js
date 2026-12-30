/* Controle de visualização sem efeito sobre a topologia ou o relógio.
 * A mesma implementação é utilizada na operação e nos testes do projeto. */
(function (root) {
    'use strict';

    function attach(svg, {minus, plus, level, fit}) {
        let base = [0,0,900,600], view = base.slice(), scale = 1, drag = null;
        const MIN = .5, MAX = 4, STEP = 1.25;

        function render() {
            svg.setAttribute('viewBox',view.join(' '));
            minus.disabled = scale <= MIN + 1e-6;
            plus.disabled = scale >= MAX - 1e-6;
            if (level) level.textContent = Math.round(scale * 100)+'%';
        }
        function zoom(factor) {
            const next = Math.max(MIN,Math.min(MAX,scale*factor));
            const cx = view[0]+view[2]/2, cy = view[1]+view[3]/2;
            scale = next;
            const width = base[2]/scale, height = base[3]/scale;
            view = [cx-width/2,cy-height/2,width,height];
            render();
        }
        function reset(bounds = base) {
            base = bounds.slice();
            scale = 1;
            view = base.slice();
            drag = null;
            render();
        }
        minus.addEventListener('click',()=>zoom(1/STEP));
        plus.addEventListener('click',()=>zoom(STEP));
        fit?.addEventListener('click',()=>reset());

        // O botão esquerdo permite deslocar a imagem ampliada, sem enviar
        // nenhum comando ao simulador. O botão direito continua reservado
        // exclusivamente à abertura do menu de operação.
        svg.addEventListener('pointerdown',event=>{
            if (event.button !== 0 || !event.isPrimary) return;
            const matrix = svg.getScreenCTM();
            if (!matrix || !matrix.a || !matrix.d) return;
            drag = {id:event.pointerId,x:event.clientX,y:event.clientY,
                start:view.slice(),sx:matrix.a,sy:matrix.d,moved:false};
        });
        svg.addEventListener('pointermove',event=>{
            if (!drag || drag.id !== event.pointerId) return;
            if (!(event.buttons & 1)) {end(event);return;}
            const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
            if (!drag.moved && Math.hypot(dx,dy)<4) return;
            if (!drag.moved) {
                drag.moved=true;
                svg.setPointerCapture(event.pointerId);
                svg.classList.add('cbt-panning');
            }
            const width=drag.start[2], height=drag.start[3];
            // Mantém o centro da vista dentro da região original, permitindo
            // deslocamento sem perder completamente o diagrama.
            const cx=Math.max(base[0],Math.min(base[0]+base[2],drag.start[0]+width/2-dx/drag.sx));
            const cy=Math.max(base[1],Math.min(base[1]+base[3],drag.start[1]+height/2-dy/drag.sy));
            view=[cx-width/2,cy-height/2,width,height];
            render();
        });
        function end(event) {
            if (!drag || drag.id !== event.pointerId) return;
            if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
            drag=null;
            svg.classList.remove('cbt-panning');
        }
        svg.addEventListener('pointerup',end);
        svg.addEventListener('pointercancel',end);
        svg.addEventListener('lostpointercapture',end);
        return {reset,zoom};
    }
    root.CBTViewport = {attach};
})(globalThis);
