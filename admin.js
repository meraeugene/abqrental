{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso=n=>(n<0?'−':'')+'₱'+Math.abs(Math.round(n)).toLocaleString('en-PH');
const short=n=>{const a=Math.abs(n);return (n<0?'−':'')+'₱'+(a>=1e6?(a/1e6).toFixed(2).replace(/\.?0+$/,'')+'M':a>=1e3?Math.round(a/1e3)+'k':Math.round(a))};
const pct=n=>Math.round(n*100)+'%';
const DAY=864e5;

/* ---------- sample data (same fleet & rates as the website) ---------- */
const CARS=[
 {id:'toyota-wigo',name:'Toyota Wigo',cat:'Hatchback',self:1300,drv:2300,units:4,u:.70,cost:420},
 {id:'toyota-vios',name:'Toyota Vios',cat:'Sedan',self:1500,drv:2500,units:5,u:.74,cost:470},
 {id:'toyota-raize',name:'Toyota Raize',cat:'Crossover',self:2000,drv:3000,units:3,u:.62,cost:610},
 {id:'toyota-avanza',name:'Toyota Avanza 2026',cat:'7-seater MPV',self:2200,drv:3200,units:4,u:.66,cost:690},
 {id:'mitsubishi-xpander',name:'Mitsubishi Xpander',cat:'7-seater MPV',self:2300,drv:3300,units:3,u:.71,cost:700},
 {id:'toyota-innova',name:'Toyota Innova',cat:'8-seater MPV',self:2800,drv:3800,units:3,u:.64,cost:860},
 {id:'toyota-fortuner',name:'Toyota Fortuner',cat:'SUV',self:3500,drv:4500,units:2,u:.69,cost:1050},
 {id:'toyota-hilux-travo',name:'Toyota Hilux Travo',cat:'Pickup',self:3500,drv:4500,units:1,u:.48,cost:1080},
 {id:'toyota-hilux-conquest',name:'Toyota Hilux Conquest',cat:'Pickup',self:3800,drv:4800,units:1,u:.41,cost:1150},
 {id:'hiace-commuter',name:'Hiace Commuter Deluxe',cat:'15-seater van',self:4000,drv:5000,units:1,u:.29,cost:1550},
 {id:'toyota-hiace-tourer',name:'Toyota Hiace Tourer',cat:'Van, with driver only',self:0,drv:6500,units:1,u:.55,cost:1700}
];
const byId=id=>CARS.find(c=>c.id===id);
/* 12 months ending Nov 2026; seasonality: Christmas, summer & Holy Week, Kagay-an fest (Aug) */
const MONTHS=[];{const end=new Date(2026,10,1);for(let i=11;i>=0;i--)MONTHS.push(new Date(end.getFullYear(),end.getMonth()-i,1))}
const SEASON={0:.92,1:.80,2:.94,3:1.10,4:1.06,5:.88,6:.82,7:1.05,8:.86,9:.90,10:.97,11:1.22};
const GROWTH=i=>.90+i*.012; // business slowly growing
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const dim=d=>new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
/* per month per car: days rented, revenue (with driver share & discounts), variable cost */
const DATA=MONTHS.map((m,mi)=>{const days=dim(m);const cars={};let rev=0,var_=0,drvDays=0,bk=0,selfRev=0,drvRev=0;
 CARS.forEach(c=>{const util=Math.min(.95,c.u*SEASON[m.getMonth()]*GROWTH(mi)*(.92+rnd()*.16));const rd=Math.round(c.units*days*util);
  const drvShare=c.self?(.28+rnd()*.1):1;const dDays=Math.round(rd*drvShare),sDays=rd-dDays;
  const r=(sDays*c.self+dDays*c.drv)*.95;/* ~5% given back in 3+ day discounts */
  const v=rd*c.cost;cars[c.id]={days:rd,rev:r,cost:v,self:sDays*c.self*.95,drv:dDays*c.drv*.95};
  rev+=r;var_+=v;drvDays+=dDays;selfRev+=sDays*c.self*.95;drvRev+=dDays*c.drv*.95;bk+=Math.round(rd/3.1)});
 const exp={
  'Car loan payments':470000,
  'Driver salaries':Math.round(drvDays*650),
  'Maintenance & repairs':Math.round(var_*.55+(mi%4===2?48000:0)),
  'Fuel, wash & supplies':Math.round(var_*.30),
  'Insurance & registration':Math.round(118000/12*12/12+ (m.getMonth()===2?65000:0)+38000),
  'Office, rent & utilities':42000,
  'Facebook ads & marketing':Math.round(15000+rnd()*9000)
 };
 const late=Math.round(bk*.08)*600;rev+=late;
 const totalExp=Object.values(exp).reduce((a,b)=>a+b,0);
 return{m,rev,exp,totalExp,profit:rev-totalExp,cars,bookings:bk,selfRev,drvRev,late}});

const PERIODS={month:[11,11,'November 2026'],q:[9,11,'September to November 2026'],ytd:[1,11,'January to November 2026'],'12m':[0,11,'December 2025 to November 2026']};
const PREV={month:[10,10],q:[6,8],ytd:null,'12m':null};
let period='month';try{const sp=localStorage.getItem('abq-admin-period');if(sp&&PERIODS[sp])period=sp}catch(e){}

function agg(a,b){const s=DATA.slice(a,b+1);const o={rev:0,totalExp:0,profit:0,bookings:0,selfRev:0,drvRev:0,late:0,exp:{},cars:{},days:0};
 s.forEach(d=>{o.rev+=d.rev;o.totalExp+=d.totalExp;o.profit+=d.profit;o.bookings+=d.bookings;o.selfRev+=d.selfRev;o.drvRev+=d.drvRev;o.late+=d.late;o.days+=dim(d.m);
  for(const k in d.exp)o.exp[k]=(o.exp[k]||0)+d.exp[k];
  for(const k in d.cars){const c=o.cars[k]||(o.cars[k]={days:0,rev:0,cost:0});c.days+=d.cars[k].days;c.rev+=d.cars[k].rev;c.cost+=d.cars[k].cost}});
 return o}

/* ---------- KPIs + insights ---------- */
const totalUnits=CARS.reduce((a,c)=>a+c.units,0);
function delta(cur,prev,label){if(prev==null)return '';const d=(cur-prev)/Math.abs(prev);const up=d>=0;
 return `<span class="delta ${up?'up':'down'}"><svg class="i" style="width:16px;height:16px"><use href="#i-${up?'up':'down'}"/></svg>${Math.abs(Math.round(d*100))}% vs ${label}</span>`}
function allocCost(o,id){/* car-level cost = variable cost + its share of fixed costs (loan, insurance, office, ads) by unit count */
 const c=byId(id);const fixed=['Car loan payments','Insurance & registration','Office, rent & utilities','Facebook ads & marketing'].reduce((a,k)=>a+(o.exp[k]||0),0);
 const drv=(o.exp['Driver salaries']||0);const totalDrvDays=Object.keys(o.cars).reduce((a,k)=>a+(byId(k).self?0:0),0);
 const share=fixed*c.units/totalUnits;const varCost=o.cars[id].cost*.85; // maintenance + fuel/wash
 const drvShare=drv*(o.cars[id].rev/o.rev)*.9;return share+varCost+drvShare}
function renderKPIs(){if(!$('#kpis'))return;const [a,b,label]=PERIODS[period];const o=agg(a,b);const pv=PREV[period]?agg(...PREV[period]):null;const pl=period==='month'?'October':'Jun–Aug';
 const util=Object.values(o.cars).reduce((s,c)=>s+c.days,0)/(totalUnits*o.days);
 const margin=o.profit/o.rev;
 if($('#periodText'))$('#periodText').textContent=`Showing ${label}.`;
 const owed=OWED.reduce((s,x)=>s+x.bal,0);
 $('#kpis').innerHTML=[
  `<div class="kpi hero"><span class="lab">Net profit</span><span class="val">${peso(o.profit)}</span>${delta(o.profit,pv&&pv.profit,pl)}<span class="hint">${pct(margin)} of every peso earned is kept</span></div>`,
  `<div class="kpi"><span class="lab">Revenue</span><span class="val">${peso(o.rev)}</span>${delta(o.rev,pv&&pv.rev,pl)}<span class="hint">${o.bookings.toLocaleString()} bookings</span></div>`,
  `<div class="kpi"><span class="lab">Expenses</span><span class="val">${peso(o.totalExp)}</span>${pv?delta(o.totalExp,pv.totalExp,pl).replace(/delta (up|down)/,m=>m.includes('up')?'delta down':'delta up'):''}<span class="hint">Loans, drivers, repairs and more</span></div>`,
  `<div class="kpi"><span class="lab">Fleet usage</span><span class="val">${pct(util)}</span>${pv?delta(util,Object.values(pv.cars).reduce((s,c)=>s+c.days,0)/(totalUnits*pv.days),pl):''}<span class="hint">of ${totalUnits} units rented on an average day</span></div>`
 ].join('');
 /* insights */
 const rows=carRows(o);const best=[...rows].sort((x,y)=>y.perUnit-x.perUnit)[0];const worst=[...rows].sort((x,y)=>x.util-y.util)[0];
 const idleDays=Math.round(worst.units*o.days*(1-worst.util));const c=byId(worst.id);
 if($('#insights'))$('#insights').innerHTML=`
  <div class="ins"><b>Best earner: ${esc(best.name)}</b><p>Each unit made <span class="money">${peso(best.perUnit)}</span> profit in this period. Worth adding another unit before peak season.</p></div>
  <div class="ins"><b>Sitting idle: ${esc(worst.name)}</b><p>Rented only ${pct(worst.util)} of the time. ${idleDays} empty days is about <span class="money">${peso(idleDays*(c.self||c.drv)*.5)}</span> missed even at half price. Try a promo or group-trip package.</p></div>
  <div class="ins"><b>Money still to collect</b><p><span class="money">${peso(owed)}</span> in balances from ${OWED.length} renters, plus <span class="money">${peso(o.late)}</span> earned from late-return fees that used to go untracked.</p></div>`}

/* ---------- charts ---------- */
const tip=$('#tip');
function showTip(e,html){tip.innerHTML=html;tip.classList.add('show');const x=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-10),y=Math.max(10,e.clientY-tip.offsetHeight-14);tip.style.left=x+'px';tip.style.top=y+'px'}
const hideTip=()=>tip.classList.remove('show');
document.addEventListener('pointermove',e=>{const t=e.target.closest('[data-tip]');if(t)showTip(e,t.dataset.tip);else hideTip()});
document.addEventListener('focusin',e=>{const t=e.target.closest('[data-tip]');if(t){const r=t.getBoundingClientRect();showTip({clientX:r.left+r.width/2,clientY:r.top},t.dataset.tip)}});
document.addEventListener('focusout',hideTip);
const mlab=d=>d.toLocaleDateString('en-PH',{month:'short'});
const mfull=d=>d.toLocaleDateString('en-PH',{month:'long',year:'numeric'});
function niceMax(v){const p=Math.pow(10,Math.floor(Math.log10(v)));return Math.ceil(v/p/.5)*.5*p}
function monthTip(d){return esc(`<b>${mfull(d.m)}</b><div class="row"><span><i class="sw" style="background:#257de0"></i>Revenue</span><b>${peso(d.rev)}</b></div><div class="row"><span><i class="sw" style="background:#f47230"></i>Expenses</span><b>${peso(d.totalExp)}</b></div><div class="row"><span>Net profit</span><b>${peso(d.profit)}</b></div>`)}
function renderLine(){if(!$('#lineChart'))return;const W=Math.max(300,$('#lineChart').clientWidth||720),narrow=W<560,H=narrow?240:300,L=narrow?48:58,R=narrow?66:78,T=14,B=34,iw=W-L-R,ih=H-T-B;const [a,b]=PERIODS[period];
 const max=niceMax(Math.max(...DATA.map(d=>d.rev)));const x=i=>L+iw*i/11,y=v=>T+ih*(1-v/max);
 const ticks=[0,.25,.5,.75,1].map(t=>t*max);
 const path=k=>DATA.map((d,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(d[k]).toFixed(1)).join('');
 const last=DATA[11];
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of monthly revenue and expenses, December 2025 to November 2026">`;
 s+=`<rect x="${x(a)-iw/22}" y="${T}" width="${x(b)-x(a)+iw/11}" height="${ih}" fill="#f3ede2"/>`;
 ticks.forEach(t=>s+=`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="#ebe6de"/><text x="${L-8}" y="${y(t)+4}" text-anchor="end">${short(t)}</text>`);
 DATA.forEach((d,i)=>{if(narrow&&i%2===0&&!(i>=a&&i<=b))return;s+=`<text x="${x(i)}" y="${H-10}" text-anchor="middle" ${i>=a&&i<=b?'style="fill:#16140f;font-weight:700"':''}>${mlab(d.m)}</text>`});
 s+=`<path d="${path('totalExp')}" fill="none" stroke="#f47230" stroke-width="2.5" stroke-dasharray="7 5" stroke-linejoin="round"/>`;
 s+=`<path d="${path('rev')}" fill="none" stroke="#257de0" stroke-width="2.5" stroke-linejoin="round"/>`;
 s+=`<circle cx="${x(11)}" cy="${y(last.rev)}" r="5" fill="#257de0" stroke="#fff" stroke-width="2"/><circle cx="${x(11)}" cy="${y(last.totalExp)}" r="5" fill="#f47230" stroke="#fff" stroke-width="2"/>`;
 const ly1=y(last.rev),ly2=y(last.totalExp),gap=Math.max(0,34-(ly2-ly1));
 s+=`<text class="lbl" x="${x(11)+10}" y="${ly1+4-gap/2}">Revenue</text><text x="${x(11)+10}" y="${ly1+19-gap/2}" style="fill:#16140f">${short(last.rev)}</text>`;
 s+=`<text class="lbl" x="${x(11)+10}" y="${ly2+4+gap/2}">Expenses</text><text x="${x(11)+10}" y="${ly2+19+gap/2}" style="fill:#16140f">${short(last.totalExp)}</text>`;
 DATA.forEach((d,i)=>s+=`<rect x="${x(i)-iw/22}" y="${T}" width="${iw/11}" height="${ih}" fill="transparent" data-tip="${monthTip(d)}" tabindex="0" aria-label="${mfull(d.m)}: revenue ${peso(d.rev)}, expenses ${peso(d.totalExp)}"/>`);
 $('#lineChart').innerHTML=s+'</svg>';
 // crosshair
 const svg=$('#lineChart svg');const ch=document.createElementNS('http://www.w3.org/2000/svg','line');ch.setAttribute('stroke','#16140f');ch.setAttribute('stroke-width','1');ch.setAttribute('y1',T);ch.setAttribute('y2',T+ih);ch.style.display='none';ch.style.pointerEvents='none';svg.appendChild(ch);
 svg.addEventListener('pointerover',e=>{const r=e.target.closest('rect[data-tip]');if(!r){ch.style.display='none';return}const cx=+r.getAttribute('x')+iw/22;ch.setAttribute('x1',cx);ch.setAttribute('x2',cx);ch.style.display=''});
 svg.addEventListener('pointerleave',()=>ch.style.display='none')}
function renderProfit(){if(!$('#profitChart'))return;const W=Math.max(300,$('#profitChart').clientWidth||1000),narrow=W<560,H=narrow?220:250,L=narrow?48:58,R=10,T=26,B=34,iw=W-L-R,ih=H-T-B;const [a,b]=PERIODS[period];
 const max=niceMax(Math.max(...DATA.map(d=>d.profit))*1.15),min=Math.min(0,...DATA.map(d=>d.profit));const y=v=>T+ih*(max-v)/(max-min);
 const bw=iw/12;let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart of net profit per month">`;
 [0,.5,1].map(t=>min+(max-min)*t).forEach(t=>s+=`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="#ebe6de"/><text x="${L-8}" y="${y(t)+4}" text-anchor="end">${short(t)}</text>`);
 const best=DATA.reduce((m,d,i)=>d.profit>DATA[m].profit?i:m,0);
 DATA.forEach((d,i)=>{const on=i>=a&&i<=b;const x0=L+bw*i+4,w=bw-8,top=y(Math.max(0,d.profit)),bot=y(Math.min(0,d.profit)),h=Math.max(2,bot-top),r=Math.min(4,w/2,h);
  const pathD=d.profit>=0?`M${x0},${bot} V${top+r} Q${x0},${top} ${x0+r},${top} H${x0+w-r} Q${x0+w},${top} ${x0+w},${top+r} V${bot} Z`:`M${x0},${top} H${x0+w} V${bot-r} Q${x0+w},${bot} ${x0+w-r},${bot} H${x0+r} Q${x0},${bot} ${x0},${bot-r} Z`;
  s+=`<path d="${pathD}" fill="${d.profit<0?'#b42a2b':on?'#7a5c2e':'#d9c7a6'}"/>`;
  if((on&&(!narrow||b-a<3))||i===best)s+=`<text class="lbl" x="${x0+w/2}" y="${top-7}" text-anchor="middle">${short(d.profit)}</text>`;
  if(!(narrow&&i%2===0&&!on))s+=`<text x="${x0+w/2}" y="${H-10}" text-anchor="middle" ${on?'style="fill:#16140f;font-weight:700"':''}>${mlab(d.m)}</text>`;
  s+=`<rect x="${L+bw*i}" y="${T}" width="${bw}" height="${ih}" fill="transparent" data-tip="${monthTip(d)}" tabindex="0" aria-label="${mfull(d.m)}: net profit ${peso(d.profit)}"/>`});
 $('#profitChart').innerHTML=s+'</svg>';
 if($('#monthTable'))$('#monthTable tbody').innerHTML=DATA.map(d=>`<tr><td data-l="Month"><b>${mfull(d.m)}</b></td><td data-l="Revenue" class="n">${peso(d.rev)}</td><td data-l="Expenses" class="n">${peso(d.totalExp)}</td><td data-l="Net profit" class="n"><b>${peso(d.profit)}</b></td><td data-l="Margin" class="n">${pct(d.profit/d.rev)}</td><td data-l="Bookings" class="n">${d.bookings}</td></tr>`).join('')}
function hbars(el,items,fmt,color){if(!$(el))return;const max=Math.max(...items.map(i=>i[1]));const tot=items.reduce((a,i)=>a+i[1],0);
 $(el).innerHTML=items.map(([t,v,extra])=>`<div class="hbar" data-tip="${esc(`<b>${esc(t)}</b><div class="row"><span>Amount</span><b>${fmt(v)}</b></div><div class="row"><span>Share</span><b>${pct(v/tot)}</b></div>`)}"><span class="t">${esc(t)}${extra?` <span class="pct">${extra}</span>`:''}</span><span class="v">${fmt(v)} <span class="pct">${pct(v/tot)}</span></span><div class="track"><div class="fill" style="width:${v/max*100}%;background:${color||'var(--ink-2)'}"></div></div></div>`).join('')}
function renderBars(){const [a,b,label]=PERIODS[period];const o=agg(a,b);
 if($('#expSub'))$('#expSub').textContent=`${label}. Total ${peso(o.totalExp)}.`;
 hbars('#expBars',Object.entries(o.exp).sort((x,y)=>y[1]-x[1]),peso,'#4a453d');
 const bk=o.bookings;hbars('#srcBars',[['Website (online booking)',Math.round(bk*.46)],['Facebook Messenger',Math.round(bk*.31)],['Phone, Viber, WhatsApp',Math.round(bk*.15)],['Walk-in & repeat clients',bk-Math.round(bk*.46)-Math.round(bk*.31)-Math.round(bk*.15)]],v=>v.toLocaleString()+' bookings','#16140f');
 hbars('#modeBars',[['Self-drive',o.selfRev],['With driver',o.drvRev]],peso,'#7a5c2e');
 const w=[['Friday',9.4],['Saturday',8.7],['Thursday',6.1],['Sunday',5.2],['Monday',4.3],['Wednesday',3.9],['Tuesday',3.4]];hbars('#dayBars',w,v=>v.toFixed(1)+' pickups','#4a453d')}

/* ---------- profit per car ---------- */
let sortK='profit',sortDir=-1;
function carRows(o){return CARS.map(c=>{const d=o.cars[c.id];const cost=allocCost(o,c.id);const profit=d.rev-cost;
 return{id:c.id,name:c.name,cat:c.cat,units:c.units,days:d.days,util:d.days/(c.units*o.days),rev:d.rev,cost,profit,perUnit:profit/c.units}})}
function renderCars(){if(!$('#carTable'))return;const [a,b]=PERIODS[period];const o=agg(a,b);const rows=carRows(o).sort((x,y)=>(typeof x[sortK]==='string'?x[sortK].localeCompare(y[sortK]):x[sortK]-y[sortK])*sortDir);
 const maxP=Math.max(...rows.map(r=>r.perUnit));
 $('#carTable tbody').innerHTML=rows.map(r=>`<tr><td data-l="Car"><div class="car-name">${esc(r.name)}</div><div class="car-sub">${esc(r.cat)}</div></td><td data-l="Units" class="n">${r.units}</td><td data-l="Days rented" class="n">${r.days.toLocaleString()}</td>
  <td data-l="Usage" class="n">${r.util<.45?`<span class="badge warn"><svg class="i"><use href="#i-alert"/></svg>${pct(r.util)} low</span>`:r.util>=.7?`<span class="badge ok"><svg class="i"><use href="#i-check"/></svg>${pct(r.util)}</span>`:pct(r.util)}</td>
  <td data-l="Revenue" class="n">${peso(r.rev)}</td><td data-l="Costs" class="n">${peso(r.cost)}</td><td data-l="Net profit" class="n"><b class="${r.profit<0?'neg':''}">${peso(r.profit)}</b></td>
  <td data-l="Profit per unit" class="n"><div class="mini"><b class="${r.perUnit<0?'neg':''}">${peso(r.perUnit)}</b><span class="track" aria-hidden="true"><span class="fill" style="display:block;width:${Math.max(0,r.perUnit/maxP*100)}%"></span></span></div></td></tr>`).join('');
 const t=rows.reduce((s,r)=>({units:s.units+r.units,days:s.days+r.days,rev:s.rev+r.rev,cost:s.cost+r.cost,profit:s.profit+r.profit}),{units:0,days:0,rev:0,cost:0,profit:0});
 $('#carTable tfoot').innerHTML=`<tr><td data-l="">All cars</td><td data-l="Units" class="n">${t.units}</td><td data-l="Days rented" class="n">${t.days.toLocaleString()}</td><td data-l="Usage" class="n">${pct(t.days/(t.units*o.days))}</td><td data-l="Revenue" class="n">${peso(t.rev)}</td><td data-l="Costs" class="n">${peso(t.cost)}</td><td data-l="Net profit" class="n">${peso(t.profit)}</td><td data-l="Profit per unit" class="n">${peso(t.profit/t.units)}</td></tr>`;
 $$('#carTable th button.sort').forEach(btn=>{const th=btn.parentElement;th.setAttribute('aria-sort',btn.dataset.k===sortK?(sortDir>0?'ascending':'descending'):'none');btn.textContent=btn.textContent.replace(/ [▲▼]$/,'')+(btn.dataset.k===sortK?(sortDir>0?' ▲':' ▼'):'')})}
$('#carTable')&&$('#carTable thead').addEventListener('click',e=>{const b=e.target.closest('button.sort');if(!b)return;const k=b.dataset.k;if(sortK===k)sortDir*=-1;else{sortK=k;sortDir=k==='name'?1:-1}renderCars()});

/* ---------- bookings, payments, reminders (live sample dates) ---------- */
const today=new Date();today.setHours(0,0,0,0);
const at=(d,h=9)=>{const x=new Date(today.getTime()+d*DAY);x.setHours(h);return x};
const fmtD=d=>d.toLocaleDateString('en-PH',{month:'short',day:'numeric'});
const fmtT=d=>d.toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'});
let REQ=[
 ['ABQ-2392','Mark T.','toyota-innova',3,7,'pending','drv'],['ABQ-2391','Siena P.','mitsubishi-xpander',5,8,'pending','self'],
 ['ABQ-2390','Grace O.','toyota-raize',4,6,'pending','self'],['ABQ-2389','Kevin R.','toyota-wigo',0,6,'accepted','self'],
 ['ABQ-2388','Team Gentry','toyota-hiace-tourer',2,5,'accepted','drv'],['ABQ-2387','Ana L.','toyota-avanza',1,4,'accepted','self'],
 ['ABQ-2386','Rica M.','toyota-fortuner',-1,3,'ongoing','self'],['ABQ-2385','J. Dela Cruz','toyota-vios',0,2,'ongoing','self'],
 ['ABQ-2384','Paolo V.','toyota-hilux-travo',-3,1,'ongoing','self'],['ABQ-2383','Leah S.','toyota-vios',-5,-1,'completed','drv']
].map(([ref,name,car,s,e,status,mode])=>{const c=byId(car);const d=e-s;const base=(mode==='drv'?c.drv:c.self)*d;return{ref,name,car,start:at(s),end:at(e,10),status,mode,total:d>=3?base*.9:base}});
/* bookings made on the website demo (same browser) show up here too */
try{const saved=JSON.parse(localStorage.getItem('abq-demo')||'[]');saved.forEach(b=>{if(!byId(b.car))return;REQ.unshift({ref:b.ref,name:b.name||'Website renter',car:b.car,start:new Date(b.start),end:new Date(b.end),status:b.status||'pending',mode:'self',total:b.total||0,web:true})})}catch(e){}
try{const ov=JSON.parse(localStorage.getItem('abq-admin-status')||'{}');REQ.forEach(r=>{if(ov[r.ref])r.status=ov[r.ref]})}catch(e){}
const saveStatus=()=>{try{const ov={};REQ.forEach(r=>{if(r.status==='accepted'||r.status==='rejected')ov[r.ref]=r.status});localStorage.setItem('abq-admin-status',JSON.stringify(ov))}catch(e){}};
const ST={pending:['Waiting for review','warn','i-clock'],accepted:['Confirmed','ok','i-check'],ongoing:['On the road','gold','i-car'],completed:['Returned','mute','i-check'],rejected:['Declined','bad','i-x']};
function renderReq(){const pend=REQ.filter(r=>r.status==='pending').length;$$('.navPending').forEach(n=>{n.textContent=pend;n.hidden=!pend});if($('#pendCount'))$('#pendCount').textContent=pend;if(!$('#reqTable'))return;
 $('#reqTable tbody').innerHTML=REQ.slice(0,12).map(r=>{const[l,c,ic]=ST[r.status]||ST.pending;return `<tr><td data-l="Ref" style="white-space:nowrap"><b>${esc(r.ref)}</b>${r.web?' <span class="badge gold">From website</span>':''}</td><td data-l="Renter" style="white-space:nowrap">${esc(r.name)}</td><td data-l="Car">${esc(byId(r.car).name)}</td><td data-l="Dates" style="white-space:nowrap">${fmtD(r.start)} – ${fmtD(r.end)}</td><td data-l="Total" class="n">${peso(r.total)}</td><td data-l="Status"><span class="badge ${c}"><svg class="i"><use href="#${ic}"/></svg>${l}</span></td>
  <td data-l="" class="n"><div class="acts">${r.status==='pending'?`<button class="btn" data-act="accepted" data-ref="${esc(r.ref)}">Accept</button><button class="btn ghost" data-act="rejected" data-ref="${esc(r.ref)}">Decline</button>`:''}</div></td></tr>`}).join('')}
$('#reqTable')&&$('#reqTable').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const r=REQ.find(x=>x.ref===b.dataset.ref);r.status=b.dataset.act;saveStatus();renderReq();renderToday();
 toast(r.status==='accepted'?`${r.ref} confirmed. ${r.name} would get an email and calendar invite.`:`${r.ref} declined. The renter is notified.`)});
function renderToday(){if(!$('#todayList'))return;$('#todayDate').textContent=today.toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'});
 const items=[];REQ.forEach(r=>{if(['accepted','ongoing'].includes(r.status)){if(+new Date(r.start).setHours(0,0,0,0)===+today)items.push([r.start,'Pickup',r]);if(+new Date(r.end).setHours(0,0,0,0)===+today)items.push([r.end,'Return',r])}});
 items.push([at(0,14),'Maintenance',{name:'Toyota Vios (unit 3)',car:'toyota-vios',note:'10,000 km service at Toyota CDO'}]);
 items.sort((a,b)=>a[0]-b[0]);
 $('#todayList').innerHTML=items.map(([t,k,r])=>`<li><span class="when">${fmtT(t)}</span><span class="what"><b>${k}: ${esc(r.name)}</b><span>${esc(r.note||byId(r.car).name+(k==='Pickup'?' · collect balance & check license':' · inspect car & fuel level'))}</span></span><span class="badge ${k==='Pickup'?'gold':k==='Return'?'ok':'mute'}">${k}</span></li>`).join('')}
const OWED=[
 {name:'Team Gentry',car:'toyota-hiace-tourer',due:at(2),bal:12500},{name:'Ana L.',car:'toyota-avanza',due:at(1),bal:4940},
 {name:'Rica M.',car:'toyota-fortuner',due:at(-1),bal:11600,late:true},{name:'Kevin R.',car:'toyota-wigo',due:at(0),bal:6020},
 {name:'Paolo V.',car:'toyota-hilux-travo',due:at(-3),bal:3200,late:true}];
const DEPS=[{name:'Rica M.',car:'toyota-fortuner',ret:at(3)},{name:'J. Dela Cruz',car:'toyota-vios',ret:at(2)},{name:'Paolo V.',car:'toyota-hilux-travo',ret:at(1)},{name:'Kevin R.',car:'toyota-wigo',ret:at(6)}];
function renderPay(){const tot=OWED.reduce((s,x)=>s+x.bal,0),late=OWED.filter(x=>x.late);if($('#owedTotal'))$('#owedTotal').textContent=peso(tot);if($('#owedLate'))$('#owedLate').textContent=late.length+' past due';if(!$('#owedTable'))return;
 $('#owedSub').textContent=`${peso(tot)} total · ${late.length} past due.`;
 $('#owedTable tbody').innerHTML=OWED.sort((a,b)=>a.due-b.due).map(x=>`<tr><td data-l="Renter" style="white-space:nowrap"><b>${esc(x.name)}</b></td><td data-l="Car">${esc(byId(x.car).name)}</td><td data-l="Due" style="white-space:nowrap">${x.late?`<span class="badge bad"><svg class="i"><use href="#i-alert"/></svg>Past due, ${fmtD(x.due)}</span>`:fmtD(x.due)}</td><td data-l="Balance" class="n"><b>${peso(x.bal)}</b></td><td data-l="" class="n"><button class="btn ghost" style="white-space:nowrap" data-remind="${esc(x.name)}">Send reminder</button></td></tr>`).join('');
 $('#depSub').textContent=`${peso(DEPS.length*3000)} held (₱3,000 per self-drive). Give back when the car returns OK.`;
 $('#depTable tbody').innerHTML=DEPS.sort((a,b)=>a.ret-b.ret).map(x=>`<tr><td data-l="Renter"><b>${esc(x.name)}</b></td><td data-l="Car">${esc(byId(x.car).name)}</td><td data-l="Return">${fmtD(x.ret)}</td><td data-l="Deposit" class="n">${peso(3000)}</td></tr>`).join('')}
$('#owedTable')&&$('#owedTable').addEventListener('click',e=>{const b=e.target.closest('[data-remind]');if(b)toast(`Demo: a payment reminder would be sent to ${b.dataset.remind} by SMS and email.`)});
function renderRem(){if(!$('#remTable'))return;const R=[
 ['Toyota Vios (unit 3)','10,000 km service',at(0),'bad','Today'],['Hiace Commuter Deluxe','Change oil & brake check',at(4),'warn','In 4 days'],
 ['Toyota Fortuner (unit 1)','LTO registration renewal',at(9),'warn','In 9 days'],['Toyota Innova (unit 2)','Insurance policy expires',at(16),'mute','In 16 days'],
 ['Toyota Wigo (unit 4)','Tire replacement (front)',at(21),'mute','In 3 weeks'],['Mitsubishi Xpander (unit 1)','Aircon cleaning',at(-2),'ok','Done']];
 const ic={bad:'i-alert',warn:'i-clock',mute:'i-clock',ok:'i-check'};
 $('#remTable tbody').innerHTML=R.map(([u,w,d,c,l])=>`<tr><td data-l="Unit"><b>${esc(u)}</b></td><td data-l="What">${esc(w)}</td><td data-l="Due">${fmtD(d)}</td><td data-l="Status"><span class="badge ${c}"><svg class="i"><use href="#${ic[c]}"/></svg>${l}</span></td></tr>`).join('')}

/* ---------- misc ---------- */
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3800)}
if($('#periodSeg')){$$('#periodSeg button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===period));$('#periodSeg').addEventListener('click',e=>{const b=e.target.closest('button[data-p]');if(!b)return;period=b.dataset.p;try{localStorage.setItem('abq-admin-period',period)}catch(e){}$$('#periodSeg button').forEach(x=>x.setAttribute('aria-pressed',x===b));renderPeriod()})}
function renderPeriod(){renderKPIs();renderLine();renderProfit();renderBars();renderCars()}
const side=$('#side'),mb=$('#menuBtn');mb.addEventListener('click',()=>{const o=side.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
$$('#sideNav a').forEach(a=>a.addEventListener('click',()=>{side.classList.remove('open');mb.setAttribute('aria-expanded','false')}));
const page=document.body.dataset.page;$$('#sideNav a').forEach(a=>{if(a.dataset.page===page){a.classList.add('on');a.setAttribute('aria-current','page')}else a.classList.remove('on')});
renderReq();renderToday();renderPay();renderRem();renderPeriod();
let rz,lastW=innerWidth;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==lastW){lastW=innerWidth;renderLine();renderProfit()}},150)});
}

/* ---------- splash: logo screen on load and when moving between admin pages ---------- */
(function(){const sp=document.getElementById('splash');if(!sp)return;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hide=()=>{sp.classList.add('out');setTimeout(()=>{sp.hidden=true},reduce?0:380)};
 const img=sp.querySelector('img');const go=()=>setTimeout(hide,reduce?150:750);
 if(img.complete)go();else{img.addEventListener('load',go,{once:true});setTimeout(hide,2000)}
 sp.addEventListener('click',hide);
 document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||a.target==='_blank')return;
  const href=a.getAttribute('href');if(!/^admin[\w-]*\.html$/.test(href)||href===(location.pathname.split('/').pop()||''))return;
  e.preventDefault();sp.hidden=false;sp.classList.remove('out');sp.classList.add('enter');setTimeout(()=>{location.href=href},reduce?0:260)});
 addEventListener('pageshow',e=>{if(e.persisted)sp.hidden=true});
})();
