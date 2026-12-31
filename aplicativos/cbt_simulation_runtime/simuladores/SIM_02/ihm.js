'use strict';
// A IHM apenas apresenta o estado do servidor e transmite comandos.
const $=id=>document.getElementById(id);
let last=null, angle=0, samples=[], stateRevision=0;
const fields={voltage:'Bateria (V)',R:'R (Ω)',L:'L (H)',K:'K (SI)',J:'J (kg·m²)',B:'Atrito',load:'Carga (N·m)',limit:'Disparo (A)'};
for(const [key,label] of Object.entries(fields)){
    const el=document.createElement('label'), input=document.createElement('input');
    el.textContent=label;input.type='number';input.step='any';input.id='p_'+key;
    input.onchange=()=>command(key+'/'+encodeURIComponent(input.value));el.append(input);$('params').append(el);
}
async function command(cmd){try{const r=await fetch('api/control/'+cmd,{method:'POST'});const s=await r.json();if(!r.ok)throw Error(s.error);stateRevision++;render(s);}catch(e){alert(e.message);}}
function toggle(){if(last)command('closed/'+Number(!last.closed));}
$('simSpeed').onchange=()=>command('speed/'+$('simSpeed').value);
$('toggle').onclick=toggle;$('breaker').onclick=toggle;$('breaker').onkeydown=e=>{if(e.key==='Enter'||e.key===' ')toggle();};
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>command(b.dataset.c));
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
function render(s){last=s;if(Number.isFinite(s.speed)&&document.activeElement!==$('simSpeed'))$('simSpeed').value=String(s.speed);$('status').textContent=s.running?'ONLINE · EXECUTANDO':'ONLINE · PAUSADO';$('fault').textContent=s.fault?'DISPARO — reset necessário':'';
    $('toggle').textContent=s.closed?'Abrir DJ01':'Fechar DJ01';$('svgV').textContent=s.voltage+' V';
    $('supply').setAttribute('stroke',s.voltage>0?'#e95757':'#39b77d');
    for(const id of ['loadwire','contact'])$(id).setAttribute('stroke',s.closed&&s.voltage>0?'#e95757':'#39b77d');
    $('contact').setAttribute('d',s.closed?'M300 65 H360':'M300 65 L355 35');
    angle=(angle+s.rpm*0.6)%360;$('rotor').setAttribute('transform',`rotate(${angle} 590 180)`);
    $('metrics').innerHTML=[['Corrente',s.current,'A'],['Rotação',s.rpm,'rpm'],['Torque',s.torque,'N·m'],['FCEM',s.emf,'V'],['Potência bateria',s.power,'W'],['Tensão motor',s.motorVoltage,'V']].map(([n,v,u])=>`<div class="metric">${n}<b>${v.toFixed(2)} ${u}</b></div>`).join('');
    for(const k of Object.keys(fields)){const e=$('p_'+k);if(document.activeElement!==e)e.value=s[k];}
}
function graph(){const c=$('trend');if(!c.clientWidth||document.hidden)return;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);for(const [key,color] of [['current','#eac85e'],['rpm','#64c9ff']]){const max=Math.max(1,...samples.map(s=>Math.abs(s[key])));ctx.strokeStyle=color;ctx.beginPath();samples.forEach((s,i)=>{const x=i*c.width/299,y=c.height/2-s[key]/max*(c.height/2-8);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();ctx.fillStyle=color;ctx.fillText(key+' escala ±'+max.toFixed(1),key==='current'?8:180,12);}}
async function poll(){const revision=stateRevision;try{const r=await fetch('api/state',{cache:'no-store'});if(!r.ok)throw Error();const s=await r.json();if(revision!==stateRevision)return;render(s);samples.push(s);if(samples.length>300)samples.shift();graph();}catch{$('status').textContent='OFFLINE';}finally{setTimeout(poll,document.hidden?1000:100);}}poll();

// O gerenciador e o IPMS fornecem a barra de comandos comum.
if (new URLSearchParams(location.search).has("embedded")) document.querySelector("header").hidden = true;

// Navegação exclusivamente visual; não interfere no modelo ou na telemetria.
for (const button of document.querySelectorAll('.motor-tabs button')) {
    button.addEventListener('click', () => {
        document.querySelector('main').dataset.view = button.dataset.view;
        for (const item of document.querySelectorAll('.motor-tabs button')) {
            item.classList.toggle('active', item === button);
        }
    });
}
