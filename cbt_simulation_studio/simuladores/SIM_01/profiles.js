/* Perfis de engenharia especializados. Ambos derivam a topologia dos objetos e
 * das conexões de projeto.json. As equações e aliases preservam os SIMs legados. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./library'));
    else root.CBTProfiles=factory(root.CBTLibrary);
})(globalThis,function(lib){
    'use strict';
    const {types,signalName:sig}=lib;
    const RPM=60/(2*Math.PI);
    function graph(project,domain,busType,closed) {
        // União de terminais por fios, nós e contatos fechados.
        const nodes=new Map();
        const key=(id,p)=>id+':'+p;
        const find=k=>{if(!nodes.has(k))return null;while(nodes.get(k)!==k)k=nodes.get(k);return k;};
        const union=(a,b)=>{const x=find(a),y=find(b);if(x!==null&&y!==null&&x!==y)nodes.set(x,y);};
        for(const o of project.objects)for(const [p,d] of Object.entries(types[o.type].ports)){
            if(d.domain===domain)nodes.set(key(o.id,p),key(o.id,p));
        }
        for(const o of project.objects){
            const ports=Object.keys(types[o.type].ports).filter(p=>types[o.type].ports[p].domain===domain);
            if(o.type===busType)for(const p of ports.slice(1))union(key(o.id,ports[0]),key(o.id,p));
            if(closed(o))union(key(o.id,'a'),key(o.id,'b'));
        }
        for(const c of project.connections)union(key(c.from.id,c.from.port),key(c.to.id,c.to.port));
        return {node:(id,p)=>find(key(id,p)),same:(a,ap,b,bp)=>{const x=find(key(a,ap));return x!==null&&x===find(key(b,bp));}};
    }
    function signalMeters(project,values){
        const map=new Map(project.objects.map(o=>[o.id,o]));
        for(const o of project.objects.filter(o=>o.type==='meter')){
            const c=project.connections.find(c=>c.to.id===o.id&&c.to.port==='input');
            const source=c&&map.get(c.from.id), measure=source&&types[source.type].measure;
            values[sig(o.id,'value')]=measure?Number(values[sig(source.id,measure)])||0:0;
        }
    }
    function bcModel(project,extension) {
        const objects=project.objects, map=new Map(objects.map(o=>[o.id,o]));
        const gens=objects.filter(o=>o.type==='bc_gen'), breakers=objects.filter(o=>o.type==='bc_breaker');
        const cpis=objects.filter(o=>o.type==='bc_cpi');
        let engine={},rpm={},closed={},iso={},interlock=0,network,live=new Set(),values={};
        const isClosed=o=>o.type==='bc_breaker'&&!!closed[o.id];
        const ready=o=>rpm[o.id]>=o.params.ready;
        function networkFor(b){return graph(project,'bc','bc_bus',o=>o.type==='bc_breaker'&&!!b[o.id]);}
        function parallel(b,e){
            const g=networkFor(b),active=new Set();
            for(const o of gens)if(e[o.id]||ready(o)){
                const n=g.node(o.id,'out');if(active.has(n))return true;active.add(n);
            }
            return false;
        }
        function calculate(){
            network=networkFor(closed);live=new Set(gens.filter(ready).map(o=>network.node(o.id,'out')));
        }
        const energized=(id,port)=>{const n=network.node(id,port);return n!==null&&live.has(n);};
        const unit=id=>map.get(id);
        const en=id=>{const o=unit(id);if(!o)return false;const p=Object.keys(types[o.type].ports).find(p=>types[o.type].ports[p].domain==='bc');return !!p&&energized(id,p);};
        const b=n=>!!closed['DJ_'+String(n).padStart(2,'0')];
        const cp=id=>unit(id)?.params;
        function refresh(){
            values={};
            for(const o of objects){
                const id=o.id,q=o.params;
                if(o.type==='bc_gen')Object.assign(values,{[sig(id,'engine')]:+!!engine[id],[sig(id,'rpm')]:rpm[id],[sig(id,'energized')]:+ready(o)});
                if(o.type==='bc_bus')Object.assign(values,{[sig(id,'energized')]:+en(id),[sig(id,'voltage')]:en(id)?q.voltage:0});
                if(o.type==='bc_breaker')Object.assign(values,{[sig(id,'closed')]:+!!closed[id],[sig(id,'energized')]:+(energized(id,'a')||energized(id,'b')),[sig(id,'side_a')]:+energized(id,'a'),[sig(id,'side_b')]:+energized(id,'b')});
                if(o.type==='bc_load')Object.assign(values,{[sig(id,'energized')]:+en(id),[sig(id,'power')]:en(id)?q.power:0});
                if(o.type==='bc_cpi')Object.assign(values,{[sig(id,'isolation')]:iso[id],[sig(id,'alarm')]:+(iso[id]<q.alarm),[sig(id,'fault')]:+(iso[id]<q.fault)});
            }
            for(const c of project.connections)if(types[unit(c.from.id).type].ports[c.from.port].domain==='bc')values['wire_'+c.id+'_energized']=+energized(c.from.id,c.from.port);
            // Aliases históricos: a identificação é pelo ID visual, nunca por posição.
            const bus=en('DCMS_E3'),v=bus?(cp('DCMS_E3')?.voltage??24):0;
            const power=objects.filter(o=>o.type==='bc_load').reduce((sum,o)=>sum+(en(o.id)?o.params.power:0),0);
            Object.assign(values,{rpm:rpm.DG1||0,dg2_rpm:rpm.DG2||0,dge_rpm:rpm.DGE||0,
                engine:+!!engine.DG1,dg2_engine:+!!engine.DG2,dge_engine:+!!engine.DGE,
                voltage:v,bus:+bus,power,current_a:v?Math.round(power*100000/v)/100:0,
                converter1_kw:values.DCAC1_power||0,converter2_kw:values.DCAC2_power||0,
                CPI1:iso.CPI1??850,CPI2:iso.CPI2??900,frequency:0,overload:+(bus&&power>100),interlock});
            for(let i=1;i<=15;i++)values['DJ_'+String(i).padStart(2,'0')]=+b(i);
            const n1=en('DGMS1'),n2=en('DGMS2'),n3=bus;
            const alive=id=>{const o=unit(id);return o?.type==='bc_gen'&&ready(o);};
            const flags={dg1:alive('DG1'),dg2:alive('DG2'),dge:alive('DGE'),dg1_line:en('DG1'),dg2_line:en('DG2'),
                dgms_bus:n1,dgms1_bus:n1,dgms2_bus:n2,dgms2_out_e4:en('DCMS_E4'),dgms2_tie:en('TIE'),
                dgms1_out:(n1&&b(3))||(n3&&b(4)),dcms_bus:n3,dcms_e3_bus:n3,dcss_e3_line:n3&&b(5),dge_line:en('DGE'),
                dj07_upper:n3,dj07_lower:en('DCMS_NE3'),dj11_upper:en('DCMS_NE3'),dj11_lower:en('DCSS_NE3'),
                dj08_upper:n3,dj08_lower:en('DGE'),dj09_lower:en('DCAC1'),dj10_lower:en('DCAC2'),dj06_lower:en('DCMS1'),
                dcss_ext:en('DCSS_NE3'),acdc1:en('DCAC1'),acdc2:en('DCAC2'),qe200_dcss:false,dcms_ne3:en('DCMS_NE3'),
                dcms_e4:en('DCMS_E4'),dcms_e3:n3,dcms1:en('DCMS1'),dcss_e3:n3&&b(5),dcss_ne3:en('DCSS_NE3')};
            for(const [k,v] of Object.entries(flags))values['en_'+k]=+!!v;
            for(let i=1;i<=2;i++){values['cpi'+i+'_alarm']=values['CPI'+i+'_alarm']||0;values['cpi'+i+'_fault']=values['CPI'+i+'_fault']||0;}
            signalMeters(project,values);
        }
        function reset(){
            engine={};rpm={};closed={};iso={};interlock=0;
            for(const o of gens){engine[o.id]=!!o.params.engine;rpm[o.id]=0;}
            for(const o of breakers)closed[o.id]=!!o.params.closed;
            for(const o of cpis)iso[o.id]=o.params.isolation;
            calculate();refresh();
        }
        function step(dt){
            if(!Number.isFinite(dt)||dt<=0||dt>3600)throw Error('Passo inválido');
            let changed=false;
            for(const o of gens){
                const was=ready(o),q=o.params,target=engine[o.id]?q.nominal:0;
                rpm[o.id]+=(1-Math.pow(q.response,dt/.5))*(target-rpm[o.id]);
                if(Math.abs(rpm[o.id]-target)<.5)rpm[o.id]=target;
                changed||=was!==ready(o);
            }
            if(changed)calculate();
            // As grandezas derivadas são atualizadas sob demanda para evitar
            // trabalho de desenho/catalogação a cada subpasso de 1 ms.
            stale=true;
            if(extension)extension({dt,project,state:state()});
        }
        let stale=false;
        function state(){if(stale){refresh();stale=false;}return {...values};}
        function set(name,value){
            interlock=0;
            try{
                if(!Number.isFinite(value))throw Error('Valor inválido');
                const alias={engine:'DG1_engine',dg2_engine:'DG2_engine',dge_engine:'DGE_engine',CPI1:'CPI1_isolation',CPI2:'CPI2_isolation'};
                let key=alias[name]||name;
                if(/^DJ_\d{2}$/.test(key))key+='_closed';
                const o=objects.find(o=>Object.keys(types[o.type].signals).some(k=>sig(o.id,k)===key));
                if(!o)throw Error('Sinal inválido');
                if(o.type==='bc_cpi'&&key===sig(o.id,'isolation')){
                    if(value<0||value>100000)throw Error('Isolamento fora da faixa');
                    iso[o.id]=value;
                }else if(o.type==='bc_gen'&&key===sig(o.id,'engine')){
                    if(![0,1].includes(value))throw Error('Use 0 ou 1');
                    const trial={...engine,[o.id]:!!value};
                    if(value&&parallel(closed,trial)){interlock=2;throw Error('Intertravamento: partida bloqueada');}
                    engine=trial;
                }else if(o.type==='bc_breaker'&&key===sig(o.id,'closed')){
                    if(![0,1].includes(value))throw Error('Use 0 ou 1');
                    const trial={...closed,[o.id]:!!value};
                    if(value&&parallel(trial,engine)){interlock=1;throw Error('Intertravamento: fechamento bloqueado');}
                    closed=trial;
                }else throw Error('Sinal não comandável');
                calculate();
            }finally{refresh();stale=false;}
        }
        reset();
        return {profile:'bc',defaultSpeed:5,timeStep:.001,step,reset,set,state,diagnostics:()=>lib.warnings(project)};
    }

    function motorModel(project,extension){
        const objects=project.objects, source=objects.find(o=>o.type==='mc_source'),breaker=objects.find(o=>o.type==='mc_breaker'),motor=objects.find(o=>o.type==='mc_motor');
        const defaults={voltage:24,R:1.2,L:.02,K:.12,J:.02,B:.002,load:.3,limit:30};
        const p={...defaults,...(motor?.params||{}),voltage:source?.params.voltage??24,limit:breaker?.params.limit??30};
        let current=0,omega=0,closed=!!breaker?.params.closed,fault=0,connected=false;
        function topology(){
            if(!source||!motor||!breaker||!closed){connected=false;return;}
            const g=graph(project,'armature','mc_bus',o=>o===breaker&&closed);
            const a=g.node(source.id,'a'),z=g.node(source.id,'b');
            connected=a!==z&&g.same(source.id,'a',motor.id,'a')&&g.same(source.id,'b',motor.id,'b');
        }
        function reset(){current=0;omega=0;closed=!!breaker?.params.closed;fault=0;topology();}
        function substep(dt){
            if(connected){
                current+=dt*(p.voltage-p.R*current-p.K*omega)/p.L;
                if(Math.abs(current)>p.limit){closed=false;fault=1;current=0;topology();}
            }else current=0;
            omega=Math.max(0,omega+dt*(p.K*current-p.B*omega-p.load)/p.J);
        }
        function step(dt){
            if(!Number.isFinite(dt)||dt<=0||dt>1)throw Error('Passo inválido');
            const n=Math.max(1,Math.ceil(dt/.0005-1e-10)),h=dt/n;
            for(let i=0;i<n;i++)substep(h);
            if(extension)extension({dt,project,state:state()});
        }
        function state(){
            const rpm=omega*RPM,torque=p.K*current,emf=p.K*omega,power=connected?p.voltage*current:0,motorVoltage=connected?p.voltage:emf;
            const values={...p,current,omega,closed,fault,rpm,torque,emf,power,motorVoltage,DJ_01:+closed};
            if(source)Object.assign(values,{[sig(source.id,'voltage')]:p.voltage,[sig(source.id,'current')]:current});
            if(breaker)Object.assign(values,{[sig(breaker.id,'closed')]:+closed,[sig(breaker.id,'tripped')]:fault,[sig(breaker.id,'current')]:current,[sig(breaker.id,'limit')]:p.limit});
            if(motor)for(const [key,value] of Object.entries({...p,voltage:motorVoltage,current,rpm,torque,emf,power}))if(Object.hasOwn(types.mc_motor.signals,key))values[sig(motor.id,key)]=value;
            signalMeters(project,values);return values;
        }
        const ranges={voltage:[0,48],R:[.5,10],L:[.01,.2],K:[.05,.5],J:[.005,.2],B:[.001,.1],load:[0,5],limit:[1,100]};
        function set(name,value){
            let key=name;
            if(name==='DJ_01'||name==='closed'||(breaker&&name===sig(breaker.id,'closed'))){
                if(!breaker||![0,1].includes(value)||(value===1&&fault))throw Error('Comando recusado');
                closed=!!value;topology();if(!connected)current=0;return;
            }
            if(source&&name===sig(source.id,'voltage'))key='voltage';
            if(breaker&&name===sig(breaker.id,'limit'))key='limit';
            if(motor&&name.startsWith(motor.id+'_'))key=name.slice(motor.id.length+1);
            // Somente parâmetros explicitamente comandáveis; não confundir a tensão medida no motor.
            if(motor&&name===sig(motor.id,'voltage'))throw Error('Sinal não comandável');
            const r=ranges[key];
            if(!r||!Number.isFinite(value)||value<r[0]||value>r[1])throw Error('Parâmetro inválido');
            p[key]=value;
        }
        reset();
        function diagnostics(){
            const notes=lib.warnings(project);
            if(!source||!breaker||!motor)notes.push('SIM 02 necessita bateria, disjuntor e motor.');
            else {
                const g=graph(project,'armature','mc_bus',o=>o===breaker);
                if(!g.same(source.id,'a',motor.id,'a')||!g.same(source.id,'b',motor.id,'b')||g.same(source.id,'a',source.id,'b'))notes.push('Circuito de armadura não fecha corretamente.');
                const open=graph(project,'armature','mc_bus',()=>false);
                if(open.same(source.id,'a',motor.id,'a')&&open.same(source.id,'b',motor.id,'b'))notes.push('Disjuntor em bypass; revise as conexões.');
            }
            return notes;
        }
        return {profile:'motorcc',defaultSpeed:2,timeStep:.0005,step,reset,set,state,diagnostics};
    }
    function createModel(project,extension){lib.validate(project);return project.profile==='bc'?bcModel(project,extension):motorModel(project,extension);}
    return {createModel};
});
