// Editor documental: os sinais são obtidos dos catálogos importados.
const board = $('graphBoard');
board.style.cssText = 'position:relative;min-height:520px;overflow:auto;border:1px solid #52657b';
let positions = JSON.parse(localStorage.getItem('fwGraphPositions') || '{}');
let origin = null;
const svgNS = 'http://www.w3.org/2000/svg';
async function saveGraph() {
    persist();
    if (server) await api('config', 'POST', {simulators:cfg, connections:links});
}
function drawBoard() {
    board.replaceChildren();
    const svg = document.createElementNS(svgNS, 'svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    board.append(svg);
    const pins = new Map();
    const entries = cfg.filter(c => c.exe);
    entries.forEach((c,i) => {
        const pos = positions[c.id] || [15+(i%3)*250,15+Math.floor(i/3)*230];
        const node = document.createElement('div');
        node.style.cssText = `position:absolute;left:${pos[0]}px;top:${pos[1]}px;width:225px;background:#10232e;border:1px solid #52788d;padding:8px`;
        const head = document.createElement('strong');
        head.textContent = `SIM ${c.id} — ${c.name}`;
        head.style.cssText = 'display:block;cursor:move;touch-action:none';
        node.append(head);
        head.onpointerdown = e => {
            head.setPointerCapture(e.pointerId);
            const x=e.clientX, y=e.clientY;
            head.onpointermove = m => {
                positions[c.id]=[Math.max(0,pos[0]+m.clientX-x),Math.max(0,pos[1]+m.clientY-y)];
                node.style.left=positions[c.id][0]+'px'; node.style.top=positions[c.id][1]+'px';
                wires();
            };
            head.onpointerup = () => {head.onpointermove=null;localStorage.setItem('fwGraphPositions',JSON.stringify(positions));drawBoard();};
        };
        const signals = Array.isArray(c.signals) ? c.signals : [];
        if (!signals.length) node.append(document.createTextNode('Sem catálogo; use cadastro manual.'));
        signals.forEach(s => {
            const name=s.name || s.signal; if (!name) return;
            const access=String(s.access || '').toUpperCase();
            const row=document.createElement('div');
            for (const direction of ['out','in']) {
                if (!access.includes(direction==='out'?'R':'W')) continue;
                const b=document.createElement('button'); b.textContent=(direction==='out'?'● → ':'→ ● ')+name;
                b.style.cssText='font-size:10px;margin:2px';
                pins.set(`${c.id}:${direction}:${name}`,b);
                b.onclick=async()=>{
                    if(direction==='out'){origin={from:c.id,out:name,meta:s};b.style.borderColor='#4ade80';return;}
                    if(!origin||origin.from===c.id)return alert('Selecione uma saída de outro simulador.');
                    if((origin.meta.unit&&s.unit&&origin.meta.unit!==s.unit)||(origin.meta.type&&s.type&&origin.meta.type!==s.type))return alert('Tipos ou unidades incompatíveis.');
                    if(links.some(l=>l.to===c.id&&l.input===name))return alert('Entrada já associada.');
                    links.push({from:origin.from,out:origin.out,to:c.id,input:name});origin=null;
                    try{await saveGraph();}catch(e){alert(e.message);}renderLinks();drawBoard();
                };row.append(b);
            }node.append(row);
        });board.append(node);
    });
    function wires(){svg.replaceChildren();const r=board.getBoundingClientRect();for(const l of links){const a=pins.get(`${l.from}:out:${l.out}`),b=pins.get(`${l.to}:in:${l.input}`);if(!a||!b)continue;const p=a.getBoundingClientRect(),q=b.getBoundingClientRect();const line=document.createElementNS(svgNS,'line');for(const [k,v] of Object.entries({x1:p.right-r.left+board.scrollLeft,y1:p.top+p.height/2-r.top+board.scrollTop,x2:q.left-r.left+board.scrollLeft,y2:q.top+q.height/2-r.top+board.scrollTop,stroke:'#4ade80','stroke-width':2}))line.setAttribute(k,v);svg.append(line);}}
    wires();
}
const oldLinks=renderLinks;
renderLinks=function(){oldLinks();drawBoard();};
$('connList').addEventListener('click',()=>{saveGraph().catch(e=>alert(e.message));});
$('addConn').addEventListener('click',()=>{saveGraph().catch(e=>alert(e.message));});
