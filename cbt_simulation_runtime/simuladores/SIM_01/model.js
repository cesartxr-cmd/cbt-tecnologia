"use strict";
// Núcleo discreto portado do BC C++ V2.1; índices elétricos preservados.
const edges = [[1,5,1,0],[2,6,12,0],[6,9,13,0],[6,8,14,0],[8,5,15,0],[5,7,3,4],[4,7,5,0],[3,7,8,0],[7,10,7,0],[10,11,11,0],[7,12,9,0],[7,13,10,0],[7,14,6,0]];
const motors = ['engine','dg2_engine','dge_engine'];
class Model {
    constructor() { this.reset(); }
    reset() {
        this.b = Array(16).fill(false);
        this.engine = Array(3).fill(false);
        this.rpm = Array(3).fill(0);
        this.iso = [850,900];
        this.live = Array(14).fill(false);
        this.interlock = 0;
        this.alphaDt = null;
        this.alpha = 0;
    }
    // Une ilhas elétricas e impede fontes simultâneas na mesma ilha.
    parallel(b, motors) {
        const group = Array.from({length:14}, (_,i)=>i);
        for (const [a,z,k,l] of edges) {
            if (!b[k] || (l && !b[l])) continue;
            const from = group[a-1], to = group[z-1];
            for (let i=0;i<14;i++) if (group[i]===to) group[i]=from;
        }
        for (let i=0;i<3;i++) for (let j=i+1;j<3;j++) {
            if ((motors[i] || this.rpm[i]>=1750) && (motors[j] || this.rpm[j]>=1750) && group[i]===group[j]) return true;
        }
        return false;
    }
    // Propagação bidirecional da energia.
    calculate() {
        this.live.fill(false);
        for (let i=0;i<3;i++) this.live[i]=this.rpm[i]>=1750;
        for (let n=0;n<14;n++) {
            let changed = false;
            for (const [a,z,k,l] of edges) {
                if (!this.b[k] || (l && !this.b[l]) || this.live[a-1] === this.live[z-1]) continue;
                this.live[a-1] = this.live[z-1] = true;
                changed = true;
            }
            if (!changed) break;
        }
    }
    step(dt) {
        if (!Number.isFinite(dt) || dt<=0) return;
        // O passo fixo reutiliza o coeficiente exato; nenhuma aproximação nova.
        if (this.alphaDt !== dt) {
            this.alphaDt = dt;
            this.alpha = 1-Math.pow(.77,dt/.5);
        }
        let topologyChanged = false;
        for (let i=0;i<3;i++) {
            const wasLive = this.rpm[i] >= 1750;
            const target = this.engine[i] ? 1800 : 0;
            this.rpm[i] += this.alpha * (target-this.rpm[i]);
            if (Math.abs(this.rpm[i]-target)<.5) this.rpm[i]=target;
            if (wasLive !== (this.rpm[i]>=1750)) topologyChanged = true;
        }
        // Comandos de disjuntores já chamam calculate() em set().
        if (topologyChanged) this.calculate();
    }
    // Valida antes de alterar o estado.
    set(k,x) {
        this.interlock=0;
        if (!Number.isFinite(x)) return false;
        if (k==='CPI1'||k==='CPI2') {
            if (x<0||x>100000) return false;
            this.iso[k==='CPI1'?0:1]=x;
        } else {
            if (x!==0&&x!==1) return false;
            const m=motors.indexOf(k);
            if (m>=0) {
                const trial=this.engine.slice(); trial[m]=!!x;
                if (x&&this.parallel(this.b,trial)) {this.interlock=2;return false;}
                this.engine=trial;
            } else {
                if (!/^DJ_(0[1-9]|1[0-5])$/.test(k)) return false;
                const trial=this.b.slice();trial[Number(k.slice(3))]=!!x;
                if (x&&this.parallel(trial,this.engine)) {this.interlock=1;return false;}
                this.b=trial;
            }
        }
        this.calculate();return true;
    }
    signals() {
        const l=this.live, power=20*(Number(l[11])+Number(l[12]));
        const s={rpm:this.rpm[0],dg2_rpm:this.rpm[1],dge_rpm:this.rpm[2],engine:+this.engine[0],dg2_engine:+this.engine[1],dge_engine:+this.engine[2],voltage:24*l[6],bus:+l[6],power,current_a:l[6]?Math.round(power*100000/24)/100:0,converter1_kw:20*l[11],converter2_kw:20*l[12],CPI1:this.iso[0],CPI2:this.iso[1],frequency:0,overload:+(l[6]&&power>100),interlock:this.interlock};
        for(let i=1;i<=15;i++) s['DJ_'+String(i).padStart(2,'0')]=+this.b[i];
        const en={
            dg1: this.rpm[0]>=1750,
            dg2: this.rpm[1]>=1750,
            dge: this.rpm[2]>=1750,
            dg1_line: this.live[0],
            dg2_line: this.live[1],
            dgms_bus: this.live[4],
            dgms1_bus: this.live[4],
            dgms2_bus: this.live[5],
            dgms2_out_e4: this.live[8],
            dgms2_tie: this.live[7],
            dgms1_out: (this.live[4]&&this.b[3])||(this.live[6]&&this.b[4]),
            dcms_bus: this.live[6],
            dcms_e3_bus: this.live[6],
            dcss_e3_line: this.live[6]&&this.b[5],
            dge_line: this.live[2],
            dj07_upper: this.live[6],
            dj07_lower: this.live[9],
            dj11_upper: this.live[9],
            dj11_lower: this.live[10],
            dj08_upper: this.live[6],
            dj08_lower: this.live[2],
            dj09_lower: this.live[11],
            dj10_lower: this.live[12],
            dj06_lower: this.live[13],
            dcss_ext: this.live[10],
            acdc1: this.live[11],
            acdc2: this.live[12],
            qe200_dcss: false,
            dcms_ne3: this.live[9],
            dcms_e4: this.live[8],
            dcms_e3: this.live[6],
            dcms1: this.live[13],
            dcss_e3: this.live[6]&&this.b[5],
            dcss_ne3: this.live[10],
        };
        for(const [k,v] of Object.entries(en)) s['en_'+k]=+v;
        for(let i=1;i<=2;i++) {s[`cpi${i}_alarm`]=+(this.iso[i-1]<100);s[`cpi${i}_fault`]=+(this.iso[i-1]<50);}
        return s;
    }
}
module.exports=Model;
