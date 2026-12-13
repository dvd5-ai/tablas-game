'use strict';
/* Lógica pura: sin DOM ni almacenamiento. Se prueba en tests/tests.html */

/* 7×8 y 8×7 son el mismo hecho: la clave siempre lleva primero el menor */
const key=(a,b)=>Math.min(a,b)+'x'+Math.max(a,b);
const parse=k=>k.split('x').map(Number);
const RANGES=[10,12,20];

function factKeys(n){const r=[];for(let a=1;a<=n;a++)for(let b=a;b<=n;b++)r.push(key(a,b));return r}
const tableKeys=(t,n)=>Array.from({length:n},(_,i)=>key(t,i+1));

/* Bloques de dificultad. Un hecho pertenece al primer bloque que contiene alguno de sus factores */
const BLOCKS=[
  {id:'A',name:'Fáciles',tables:[1,2,5,10]},
  {id:'B',name:'Con truco',tables:[3,4,9]},
  {id:'C',name:'Medias',tables:[6,7,8]},
  {id:'D',name:'11 y 12',tables:[11,12]},
  {id:'E',name:'Del 13 al 20',tables:[13,14,15,16,17,18,19,20]}
];
const blockOf=k=>{const [a,b]=parse(k);return BLOCKS.find(x=>x.tables.includes(a)||x.tables.includes(b)).id};
const blockKeys=(id,n)=>factKeys(n).filter(k=>blockOf(k)===id);

const BOSS_SETS=[
  {id:'classic',name:'Clásico (6–8)',min:10,limit:2000,need:15,keys:['6x6','6x7','6x8','7x7','7x8','8x8']},
  {id:'advanced',name:'Avanzado (11 y 12)',min:12,limit:3000,need:15,keys:['6x12','7x12','8x12','9x12','11x11','11x12','12x12']},
  {id:'titan',name:'Titán (13 al 19)',min:20,limit:6000,need:10,keys:['13x13','13x14','13x17','14x16','15x17','16x18','17x17','17x19','18x19','19x19']},
  {id:'mine',name:'Tus más difíciles',min:10,limit:4000,need:12,keys:null}
];

/* Repetición espaciada: caja 0 = repaso inmediato; cada repaso acertado alarga el intervalo */
const GAPS=[0,10*6e4,864e5,3*864e5,7*864e5,14*864e5,30*864e5];

const speed=f=>f&&f.t&&f.t.length?f.t.reduce((a,b)=>a+b,0)/f.t.length:null;
/* Calcular 14×17 lleva más que recordar 3×4 */
const slowLimit=k=>parse(k)[1]>12?3500:1500;
const isDue=(f,now)=>!f||!f.n||!f.due||f.due<=now;

function status(f,k){
  if(!f||!f.n) return 'none';
  if(!f.streak) return 'weak';
  if(f.streak>=3&&speed(f)<slowLimit(k)) return 'ok';
  return f.err&&f.streak<2?'weak':'mid';
}

function weight(f,k){
  const st=status(f,k), sp=speed(f), lim=slowLimit(k);
  let w=1+Math.min(f?f.err:0,5)*1.5;
  if(sp>lim+1000) w+=3; else if(sp>lim) w+=1.5;
  if(BOSS_SETS[0].keys.includes(k)) w+=2;
  if(st==='weak') w+=4;
  if(st==='none') w+=1.5;
  if(st==='ok') w*=.3;
  return w;
}

/* Devuelve el hecho actualizado tras una respuesta. No modifica el original */
function applyAnswer(f,ok,time,now){
  const r={n:0,ok:0,err:0,streak:0,box:0,t:[],...f};
  r.n++;
  if(ok){
    r.ok++;r.streak++;r.t=[...r.t,Math.round(time)].slice(-3);
    // Solo sube de caja si el repaso tocaba: acertar varias veces seguidas no es espaciar
    if(!r.box||!r.due||now>=r.due){r.box=Math.min(r.box+1,GAPS.length-1);r.due=now+GAPS[r.box]}
  }else{r.err++;r.streak=0;r.box=0;r.due=now}
  return r;
}

/* Primero lo vencido (o nuevo); dentro de eso, sorteo ponderado por dificultad */
function chooseFact(facts,pool,current,now,rnd=Math.random){
  const rest=pool.length>1?pool.filter(k=>k!==current):pool;
  const due=rest.filter(k=>isDue(facts[k],now));
  const list=due.length?due:rest;
  let x=rnd()*list.reduce((s,k)=>s+weight(facts[k],k),0);
  return list.find(k=>(x-=weight(facts[k],k))<=0)||list[list.length-1];
}

/* Practicados cuyo repaso ya toca antes de la fecha límite */
const dueKeys=(facts,keys,limit)=>keys.filter(k=>facts[k]&&facts[k].n&&isDue(facts[k],limit));

const freshState=()=>({facts:{},errors:[],maxStreak:0,range:12,theme:'dark',sound:true,pb:{},xp:0,day:null,dayStreak:0,hits:0,medals:[]});

/* Convierte el progreso v1 (7x8 y 8x7 separados) al formato v2 */
function migrate(old){
  const s=freshState();
  for(const p of ['maxStreak','range','theme','sound']) if(old[p]!==undefined) s[p]=old[p];
  for(const [k,f] of Object.entries(old.facts||{})){
    const id=key(...parse(k)), prev=s.facts[id];
    if(!prev){s.facts[id]={...f,t:[...(f.t||[])]};continue}
    s.facts[id]={n:prev.n+f.n,ok:prev.ok+f.ok,err:prev.err+f.err,streak:Math.min(prev.streak,f.streak),
      t:[...prev.t,...(f.t||[])].slice(-3),box:Math.min(prev.box||0,f.box||0),due:Math.min(prev.due||0,f.due||0)};
  }
  s.errors=(old.errors||[]).map(e=>({...e,k:key(...parse(e.k))}));
  if(old.pb&&old.pb.base) s.pb.classic=old.pb.base;
  return s;
}

/* ===== Recompensas ===== */
/* Cada nivel pide un poco más de XP que el anterior */
const levelOf=xp=>Math.floor(Math.sqrt(xp/60))+1;
const levelStart=l=>60*(l-1)**2;
const xpFor=(mult,fast,gold)=>(10*mult+(fast?5:0))*(gold?3:1);

const dayId=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
/* Racha de días seguidos practicando */
function touchDay(state,date){
  const today=dayId(date);
  if(state.day===today) return false;
  const y=new Date(date.getFullYear(),date.getMonth(),date.getDate()-1);
  state.dayStreak=state.day===dayId(y)?state.dayStreak+1:1;
  state.day=today;
  return true;
}

const MEDALS=[
  {id:'first',icon:'🌱',name:'Primer acierto',test:s=>s.hits>=1},
  {id:'s10',icon:'🔥',name:'Racha de 10',test:s=>s.maxStreak>=10},
  {id:'s25',icon:'⚡',name:'Racha de 25',test:s=>s.maxStreak>=25},
  {id:'s50',icon:'🚀',name:'Racha de 50',test:s=>s.maxStreak>=50},
  {id:'h100',icon:'💯',name:'100 aciertos',test:s=>s.hits>=100},
  {id:'h500',icon:'🏔️',name:'500 aciertos',test:s=>s.hits>=500},
  {id:'d3',icon:'📅',name:'3 días seguidos',test:s=>s.dayStreak>=3},
  {id:'d7',icon:'🗓️',name:'7 días seguidos',test:s=>s.dayStreak>=7},
  {id:'l5',icon:'⭐',name:'Nivel 5',test:s=>levelOf(s.xp)>=5},
  {id:'l10',icon:'🌟',name:'Nivel 10',test:s=>levelOf(s.xp)>=10},
  {id:'boss',icon:'👑',name:'Primer jefe',test:s=>Object.keys(s.pb).length>0}
];
const newMedals=state=>MEDALS.filter(m=>!state.medals.includes(m.id)&&m.test(state));
