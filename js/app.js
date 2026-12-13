'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const secs=ms=>(ms/1000).toFixed(2)+'s';
const DAY=864e5;

const FIRE=8; // aciertos seguidos para el modo fuego
const PRAISE=['¡Correcto!','¡Genial!','¡Brutal!','¡Eso es!','¡Crack!','¡Imparable!','¡Perfecto!','¡Qué mente!'];

/* ===== Persistencia ===== */
const KEY='tablasTurbo.v2', OLD_KEY='tablasTurbo.v1';
function load(){
  try{
    const cur=localStorage.getItem(KEY);
    if(cur) return {...freshState(),...JSON.parse(cur)};
    const old=localStorage.getItem(OLD_KEY); // la copia v1 se conserva sin tocar
    if(old) return migrate(JSON.parse(old));
  }catch(e){}
  return freshState();
}
let S=load();
if(!RANGES.includes(S.range)) S.range=12;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};

const statusOf=k=>status(S.facts[k],k);
const speedOf=k=>speed(S.facts[k]);
const allKeys=()=>factKeys(S.range);
const mastered=keys=>keys.filter(k=>statusOf(k)==='ok').length;
const tableDone=t=>tableKeys(t,S.range).every(k=>statusOf(k)==='ok');
const activeBlocks=()=>BLOCKS.map(b=>({...b,keys:blockKeys(b.id,S.range)})).filter(b=>b.keys.length);
/* Bloque recomendado: el primero con menos del 80 % dominado */
const nextBlock=()=>activeBlocks().find(b=>mastered(b.keys)<b.keys.length*.8);

function record(a,b,ok,time,given){
  const k=key(a,b), tables=[...new Set([a,b])].filter(t=>t<=S.range);
  const hadTables=tables.filter(tableDone), block=activeBlocks().find(x=>x.keys.includes(k));
  const hadBlock=block&&mastered(block.keys)===block.keys.length;
  S.facts[k]=applyAnswer(S.facts[k],ok,time,Date.now());
  if(!ok) S.errors=[...S.errors,{k,given,at:Date.now()}].slice(-100);
  const newTable=tables.find(t=>!hadTables.includes(t)&&tableDone(t));
  if(block&&!hadBlock&&mastered(block.keys)===block.keys.length){toast(`⭐ ¡Bloque ${block.name} completado!`);Sound.fanfare()}
  else if(newTable){toast(`🏆 ¡Dominaste la tabla del ${newTable}!`);Sound.fanfare()}
  save();header();
}

/* ===== Sonido (Web Audio) ===== */
const Sound={
  ctx:null,
  tone(f,d=.1,type='sine',vol=.12,at=0,end=f){
    if(!S.sound) return;
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    const c=this.ctx||(this.ctx=new AC());
    if(c.state==='suspended') c.resume();
    const o=c.createOscillator(), g=c.createGain(), t=c.currentTime+at;
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g).connect(c.destination);o.start(t);o.stop(t+d);
  },
  click(){this.tone(520,.035,'triangle',.05)},
  good(streak,fast){const base=523*2**(Math.min(streak,12)/12);(fast?[1,1.26,1.5]:[1,1.26]).forEach((m,i)=>this.tone(base*m,.18,'sine',.09,i*.045))},
  bad(){this.tone(392,.16,'sine',.06);this.tone(330,.24,'sine',.05,.11)}, // suave: avisa sin castigar
  fanfare(){[523,659,784,1047].forEach((f,i)=>this.tone(f,.22,'triangle',.1,i*.09))},
  levelUp(){[392,523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.3,'square',.05,i*.07))},
  gold(){[1047,1319,1568,2093].forEach((f,i)=>this.tone(f,.16,'sine',.09,i*.05))},
  hit(){this.tone(220,.18,'square',.09,0,60)}
};

/* ===== Efectos ===== */
const cv=$('#fx'), cx=cv.getContext('2d'); let parts=[], fxOn=false, fxLast=0;
function burst(el,n){
  if(reduced.matches) return;
  cv.width=innerWidth;cv.height=innerHeight;
  const r=el.getBoundingClientRect(), col=['#6366F1','#10B981','#F59E0B','#F43F5E'];
  for(let i=0;i<n;i++){const a=Math.random()*6.28,v=80+Math.random()*260;parts.push({x:r.x+r.width/2,y:r.y+r.height/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,life:.7,c:col[i%4]})}
  if(!fxOn){fxOn=true;fxLast=performance.now();requestAnimationFrame(drawFx)}
}
function drawFx(now){
  const dt=Math.max(0,Math.min((now-fxLast)/1000,.05));fxLast=now;
  cx.clearRect(0,0,cv.width,cv.height);
  parts=parts.filter(p=>(p.life-=dt)>0);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;cx.globalAlpha=Math.min(1,p.life*2);cx.fillStyle=p.c;cx.fillRect(p.x,p.y,6,6)}
  if(parts.length) requestAnimationFrame(drawFx); else fxOn=false;
}
function countUp(el,to,fmt=Math.round,ms=700){
  if(reduced.matches){el.textContent=fmt(to);return}
  const t0=performance.now();
  (function f(now){const p=Math.max(0,Math.min((now-t0)/ms,1));el.textContent=fmt(to*(1-(1-p)**3));if(p<1)requestAnimationFrame(f)})(t0);
}
const toasts=[];
function toast(msg){toasts.push(msg);if(toasts.length===1) showToast()}
function showToast(){
  const t=$('#toast');t.textContent=toasts[0];
  t.animate([{opacity:0,transform:'translateY(20px) scale(.8)'},{opacity:1,transform:'none',offset:.12},{opacity:1,offset:.85},{opacity:0}],{duration:1900});
  setTimeout(()=>{toasts.shift();if(toasts.length) showToast()},1900);
}
/* Texto que sube desde un elemento: "+35 XP" */
function floatText(el,text,cls=''){
  if(reduced.matches) return;
  const r=el.getBoundingClientRect(), d=document.createElement('div');
  d.className='float '+cls;d.textContent=text;
  d.style.left=`${r.x+r.width/2}px`;d.style.top=`${r.y}px`;
  document.body.append(d);
  d.animate([{opacity:0,transform:'translate(-50%,10px) scale(.5)'},{opacity:1,transform:'translate(-50%,-20px) scale(1.3)',offset:.25},{opacity:0,transform:'translate(-50%,-90px) scale(1)'}],{duration:900,easing:'ease-out'}).onfinish=()=>d.remove();
}
/* Cartel grande para rachas y niveles */
function banner(text){
  if(reduced.matches){toast(text);return}
  const d=document.createElement('div');d.className='banner';d.textContent=text;d.style.top=`%`;document.body.append(d);
  d.animate([{opacity:0,transform:'scale(.3) rotate(-8deg)'},{opacity:1,transform:'scale(1.15) rotate(2deg)',offset:.25},{opacity:1,transform:'scale(1)',offset:.75},{opacity:0,transform:'scale(1.4)'}],{duration:1100}).onfinish=()=>d.remove();
}
function flash(color){const v=$('#veil');if(reduced.matches) return;v.style.background=color;v.animate([{opacity:.28},{opacity:0}],350)}
function shake(el){if(!reduced.matches) el.animate([{transform:'none'},{transform:'translate(-9px,3px) rotate(-1deg)'},{transform:'translate(8px,-3px) rotate(1deg)'},{transform:'translate(-5px,2px)'},{transform:'none'}],320)}
function confetti(n=160){
  if(reduced.matches) return;
  cv.width=innerWidth;cv.height=innerHeight;
  const col=['#6366F1','#10B981','#F59E0B','#F43F5E','#22D3EE','#FDE047'];
  for(let i=0;i<n;i++) parts.push({x:Math.random()*innerWidth,y:-Math.random()*200,vx:(Math.random()-.5)*160,vy:60+Math.random()*220,life:1.6+Math.random(),c:col[i%col.length]});
  if(!fxOn){fxOn=true;fxLast=performance.now();requestAnimationFrame(drawFx)}
}

/* Suma XP, avisa al subir de nivel y entrega medallas */
function reward(xp){
  const before=levelOf(S.xp);
  S.xp+=xp;
  if(touchDay(S,new Date())&&S.dayStreak>1) toast(`📅 ¡${S.dayStreak} días seguidos!`);
  const after=levelOf(S.xp);
  if(after>before){banner(`⬆️ ¡Nivel ${after}!`);confetti();Sound.levelUp()}
  for(const m of newMedals(S)){S.medals.push(m.id);toast(`${m.icon} Medalla: ${m.name}`)}
  save();header();
}
function header(){
  const total=allKeys(), done=mastered(total);
  const lv=levelOf(S.xp), from=levelStart(lv), to=levelStart(lv+1);
  $('#summary').textContent=`Dominadas ${done}/${total.length} · Racha máx. ${S.maxStreak}`;
  $('#levelTxt').textContent=`⭐ Nivel ${lv} · ${S.xp} XP (faltan ${to-S.xp})${S.dayStreak>1?` · 📅 ${S.dayStreak} días`:''}`;
  $('#xpBar>div').style.transform=`scaleX(${(S.xp-from)/(to-from)})`;
  $('#progress>div').style.transform=`scaleX(${done/total.length})`;
  $('#soundBtn').textContent=S.sound?'🔊':'🔇';$('#soundBtn').setAttribute('aria-pressed',S.sound);
}

/* ===== Repasos pendientes ===== */
const dueNow=()=>dueKeys(S.facts,allKeys(),Date.now());
function dueText(){
  const now=dueNow().length, soon=dueKeys(S.facts,allKeys(),Date.now()+DAY).length-now;
  return `🔁 Repasos pendientes ahora: ${now} · En las próximas 24 h: ${soon} más`;
}

/* ===== Modo 1: Mapa ===== */
let filterOn=false, sel=[7,8];
const trivial=n=>[1,2,5,10].includes(n);
const cell=(a,b)=>$(`#grid [data-a="${a}"][data-b="${b}"]`);
function renderBlocks(){
  const next=nextBlock();
  $('#blocks').innerHTML=activeBlocks().map(b=>{
    const done=mastered(b.keys), isNext=next&&next.id===b.id;
    return `<div class="block${isNext?' next':''}">
      ${isNext?'<span class="badge">★ Recomendado</span>':''}
      <b>${b.id}. ${b.name}</b><span class="mut">Tablas: ${b.tables.filter(t=>t<=S.range).join(', ')}</span>
      <div class="bar meter" aria-hidden="true"><div style="transform:scaleX(${done/b.keys.length})"></div></div>
      <span class="mut num">${done}/${b.keys.length} dominadas</span>
      <button data-action="block" data-block="${b.id}">Practicar</button></div>`;
  }).join('');
}
function renderMap(){
  renderBlocks();
  const n=S.range, g=$('#grid'); let html='<span class="hc hr corner">×</span>', need=0;
  if(sel[0]>n||sel[1]>n) sel=[7,8];
  g.style.gridTemplateColumns=`repeat(${n+1},minmax(0,1fr))`;
  $('#gridWrap').style.minWidth=`${(n+1)*(matchMedia('(pointer:coarse)').matches?34:28)}px`; // en pantallas estrechas se desplaza en vez de encoger
  for(let b=1;b<=n;b++) html+=`<span class="hc">${b}</span>`;
  for(let a=1;a<=n;a++){
    html+=`<span class="hr">${a}</span>`;
    for(let b=1;b<=n;b++){
      const off=filterOn&&(trivial(a)||trivial(b)||a>b); if(!off) need++;
      const st=statusOf(key(a,b));
      const name={none:'sin practicar',mid:'en proceso',ok:'dominada',weak:'por reforzar'}[st];
      html+=`<button class="${st}${off?' off':''}" data-a="${a}" data-b="${b}" tabindex="${a===sel[0]&&b===sel[1]?0:-1}" aria-label="${a} por ${b}, ${name}">${a*b}</button>`;
    }
  }
  g.innerHTML=html;$('#mirror').innerHTML='';
  $('#filterBtn').classList.toggle('on',filterOn);$('#filterBtn').setAttribute('aria-pressed',filterOn);
  $('#filterMsg').textContent=filterOn?`Sin las fáciles (1, 2, 5, 10) ni los duplicados: ¡solo ${need} de ${n*n} operaciones por memorizar!`:'';
}
function selectCell(a,b){
  sel=[a,b];
  $$('#grid .hl').forEach(e=>e.classList.remove('hl'));
  $$('#grid button').forEach(e=>e.tabIndex=-1);
  const c=cell(a,b), m=cell(b,a); c.tabIndex=0; c.classList.add('hl'); m.classList.add('hl');
  const mid=e=>[e.offsetLeft+e.offsetWidth/2,e.offsetTop+e.offsetHeight/2];
  const [x1,y1]=mid(c),[x2,y2]=mid(m);
  $('#mirror').innerHTML=a===b?'':`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  if(a!==b) $('#mirror').animate([{opacity:0},{opacity:1}],300);
  $('#mirrorMsg').textContent=a===b?`Cuadrado perfecto: ${a}×${a} = ${a*a} es su propio espejo.`:`Regla del espejo: ${a}×${b} y ${b}×${a} son exactamente lo mismo (${a*b}).`;
}
const fromEvent=e=>{const c=e.target.closest('[data-a]');if(c)selectCell(+c.dataset.a,+c.dataset.b)};
['pointerover','focusin','click'].forEach(t=>$('#grid').addEventListener(t,fromEvent));
$('#grid').addEventListener('keydown',e=>{
  const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key]; if(!d) return;
  e.preventDefault();
  const lim=v=>Math.min(S.range,Math.max(1,v));
  cell(lim(sel[0]+d[0]),lim(sel[1]+d[1])).focus();
});
$('#filterBtn').onclick=()=>{filterOn=!filterOn;renderMap()};

/* ===== Modo 2: Laboratorio ===== */
function renderLab(){
  const a=+$('#selA').value, b=+$('#selB').value, t=trick(a,b), isRow=a===t.x;
  const rows=a+(isRow?t.ghost:0), cols=b+(isRow?0:t.ghost);
  const d=$('#dots'); d.style.gridTemplateColumns=`repeat(${cols},minmax(0,26px))`;
  d.style.gap=cols>12?'2px':'4px';
  d.setAttribute('aria-label',`${a} filas de ${b} bloques, total ${a*b}`);
  let html='';
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const i=isRow?r:c; let g=0,acc=t.parts[0];
    while(i>=acc&&g<t.parts.length-1) acc+=t.parts[++g];
    html+=`<div class="dot ${i>=t.x?'ghost':'g'+g}" style="animation-delay:${r*30+c*10}ms"></div>`;
  }
  d.innerHTML=html;
  $('#labEq').innerHTML=`${a} × ${b} = <span id="labRes">0</span>`;
  countUp($('#labRes'),a*b,Math.round,900);
  $('#trickName').textContent=t.name;
  $('#steps').innerHTML=t.steps.map((s,i)=>`<li style="animation-delay:${250+i*350}ms">${s}</li>`).join('');
}
const options=n=>Array.from({length:n},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('');
$('#selA').innerHTML=$('#selB').innerHTML=options(20); $('#selA').value=7; $('#selB').value=8;
$('#selA').onchange=$('#selB').onchange=$('#replay').onclick=renderLab;

/* ===== Selectores que dependen del rango ===== */
function fillSelects(){
  const focus=$('#focus'), boss=$('#bossSel'), prevF=focus.value, prevB=boss.value;
  focus.innerHTML='<option value="all">Todas las tablas</option>'
    +activeBlocks().map(b=>`<option value="b${b.id}">Bloque ${b.id}: ${b.name}</option>`).join('')
    +Array.from({length:S.range},(_,i)=>`<option value="t${i+1}">Tabla del ${i+1}</option>`).join('');
  boss.innerHTML=BOSS_SETS.filter(b=>b.min<=S.range).map(b=>`<option value="${b.id}">${b.name}</option>`).join('');
  if([...focus.options].some(o=>o.value===prevF)) focus.value=prevF;
  if([...boss.options].some(o=>o.value===prevB)) boss.value=prevB;
}
const bossSet=()=>BOSS_SETS.find(b=>b.id===$('#bossSel').value);
/* "Tus más difíciles": las practicadas sin dominar con más peso */
const hardest=(n)=>allKeys().filter(k=>S.facts[k]&&statusOf(k)!=='ok').sort((x,y)=>weight(S.facts[y],y)-weight(S.facts[x],x)).slice(0,n);
function bossInfo(){
  const b=bossSet();
  const list=b.keys||hardest(8);
  $('#bossDesc').textContent=`${list.length?list.map(k=>k.replace('x','×')).join(' · '):'Aún no tienes suficientes datos: practica un poco primero.'} — Solo hacen daño los aciertos en menos de ${b.limit/1000} s. Se necesitan ${b.need} golpes.`;
  pbText();
}
function pbText(){
  const b=bossSet();
  $('#pbTxt').textContent=b.keys?`🏅 Récord: ${S.pb[b.id]?secs(S.pb[b.id]):'—'}`:'';
}
$('#bossSel').onchange=bossInfo;

/* ===== Modos 3 y 4: Motor de juego ===== */
let G=null, turn=0, queue=[], lastStart=null;
/* opts: pool, table (tabla enfocada), goal (preguntas), boss */
function start(view,type,opts){
  if(!opts.pool.length){toast('No hay operaciones para practicar todavía.');return}
  if(G) abort();
  lastStart=[view,type,opts];
  $$('.results').forEach(e=>e.innerHTML='');
  show(view);
  G={view,type,goal:20,...opts,asked:0,ok:0,err:0,streak:0,best:0,score:0,times:[],elapsed:0,qTime:0,lock:0,typed:'',hits:0,log:[],missed:new Set(),memo:'',memoDone:false,good:false,wait:false,waitFrom:0,gold:false,xp:0,paused:false,last:performance.now(),cur:null,a:0,b:0};
  $(`#v-${view} .setup`).hidden=true;
  $(`#v-${view} .host`).append(stageEl);
  document.body.classList.add('playing');scrollTo(0,0);
  $('#pauseScr').hidden=true;$('#hpBar').hidden=type!=='boss';
  $('#hpBar div').style.transform='scaleX(1)';
  $('#fb').textContent='';
  document.activeElement.blur();
  next();hud();G.raf=requestAnimationFrame(loop);
}
function abort(){cancelAnimationFrame(G.raf);G=null;$('#parking').append(stageEl);document.body.classList.remove('playing')}
function pick(){
  turn++;
  const i=queue.findIndex(r=>r.due<=turn&&G.pool.includes(r.k));
  if(i>=0) return queue.splice(i,1)[0].k;
  return chooseFact(S.facts,G.pool,G.cur,Date.now());
}
function next(){
  G.cur=pick();G.typed='';G.qTime=0;G.lock=0;G.good=false;G.wait=false;
  $('#stage').classList.remove('fixing');$('#fix').hidden=true;$('#q').hidden=$('#ans').hidden=$('#pad').hidden=false;pips();
  $('#stage').classList.toggle('fire',G.streak>=FIRE);
  G.gold=G.asked>0&&Math.random()<.12;$('#stage').classList.toggle('gold',G.gold);
  let [a,b]=parse(G.cur);
  // Con tabla enfocada se muestra "7 × n"; si no, el orden se alterna para aprender ambos sentidos
  if(G.table?b===G.table:Math.random()<.5) [a,b]=[b,a];
  G.a=a;G.b=b;
  $('#q').innerHTML=`<i class="f1">${a}</i> × <i class="f2">${b}</i>`;window.speechSynthesis?.cancel();$('#ans').textContent='';$('#ans').classList.remove('bad','ok');
  if(!reduced.matches) $('#q').animate([{opacity:0,transform:'translateX(30px)'},{opacity:1,transform:'none'}],{duration:130,easing:'ease-out'});
}
function tick(now=performance.now()){
  const dt=Math.max(0,now-G.last);G.last=Math.max(G.last,now);
  if(G.paused||G.wait) return; // tras un error el juego espera: leer no gasta tiempo
  if(G.lock){G.lock-=dt;if(G.lock<=0) advance()}
  else{G.elapsed+=dt;G.qTime+=dt}
}
function advance(){
  G.lock=0;
  if((G.type==='count'&&G.asked>=G.goal)||(G.type==='boss'&&G.hits>=G.boss.need)) finish();
  else{next();$('#fb').textContent=''}
}
function loop(now){
  if(!G) return;
  tick(now); if(!G) return;
  if(G.type==='time'&&G.elapsed>=60000) return finish();
  const left=G.type==='time'?1-G.elapsed/60000:Math.max(0,1-G.qTime/(G.type==='boss'?G.boss.limit:6000));
  const bar=$('#timeBar>div');
  $('#timeBar').hidden=G.type==='count'; // en preguntas normales primero se acierta, sin reloj a la vista
  bar.style.transform=`scaleX(${Math.max(0,left)})`;
  bar.children[1].style.opacity=Math.min(1,Math.max(0,(.7-left)*3));
  bar.children[2].style.opacity=Math.min(1,Math.max(0,(.35-left)*4));
  $('#clock').textContent=G.type==='time'?`⏱ ${Math.ceil((60000-G.elapsed)/1000)}s`:G.type==='boss'?`⏱ ${secs(G.elapsed)}`:`Pregunta ${Math.min(G.asked+(G.lock?0:1),G.goal)}/${G.goal}`;
  G.raf=requestAnimationFrame(loop);
}
const mult=s=>s>=10?5:s>=6?3:s>=3?2:1;
function hud(){
  $('#score').textContent=`${G.score} pts`;
  const m=mult(G.streak);
  $('#combo').textContent=(m>1?`🔥 x${m} · ${G.streak}`:`Racha ${G.streak}`)+` · 🎁 en ${10-S.hits%10}`;
}
function press(k){
  if(!G||G.paused) return;
  if(G.wait){if(k==='⏎') cont(); else memo(k); return}
  if(G.lock){if(!G.good) return;advance();if(!G) return} // quien va rápido puede seguir escribiendo
  if(k==='⌫') G.typed=G.typed.slice(0,-1);
  else if(k==='⏎'){if(G.typed) answer();return}
  else if(G.typed.length<3) G.typed+=k;
  $('#ans').textContent=G.typed;
  if(G.typed.length>=String(G.a*G.b).length) answer();
}
function answer(){
  tick(); if(!G||G.lock) return;
  const {a,b}=G, good=+G.typed===a*b, t=G.qTime;
  G.asked++;
  G.log.push({a,b,given:+G.typed,good});
  record(a,b,good,t,+G.typed);
  if(S.sound) navigator.vibrate?.(good?18:35);
  if(good){
    G.ok++;G.streak++;G.times.push(t);
    const before=mult(G.streak-1), m=mult(G.streak);
    G.score+=10*m;
    S.maxStreak=Math.max(S.maxStreak,G.streak);save();header();
    Sound.good(G.streak,t<2000);burst($('#ans'),m*10);
    if(m>before&&!reduced.matches) $('#combo').animate([{transform:'scale(1)'},{transform:'scale(1.8)'},{transform:'scale(1)'}],400);
    let msg=`✓ ${PRAISE[Math.floor(Math.random()*PRAISE.length)]} ${a} × ${b} = ${a*b} en ${secs(t)}`;
    if(G.type==='boss'){
      if(t<G.boss.limit){G.hits++;shake($('#stage'));Sound.hit();msg='💥 ¡Golpe al jefe! '+secs(t)} else msg=`🛡️ Correcto, pero el jefe lo bloqueó (más de ${G.boss.limit/1000} s)`;
      $('#hpBar div').style.transform=`scaleX(${1-G.hits/G.boss.need})`;
    }
    $('#fb').style.color='var(--oktx)';$('#fb').textContent=msg;hud();
    $('#ans').textContent='✓ '+a*b;$('#ans').classList.add('ok');
        let gain=xpFor(m,t<slowLimit(G.cur),G.gold)*(G.streak>=FIRE?2:1);
    S.hits++;G.good=true;G.lock=800;pips();
    if(G.streak===FIRE){banner('🔥 MODO FUEGO · XP x2');Sound.levelUp()}
    $('#stage').classList.toggle('fire',G.streak>=FIRE);
    if(S.hits%10===0){ // cofre cada 10 aciertos, con premio sorpresa
      const bonus=20+Math.floor(Math.random()*81);gain+=bonus;
      banner(`🎁 Cofre: +${bonus} XP`);Sound.gold();confetti(70);
    }
    if(G.missed.delete(G.cur)){gain+=20;banner('💪 ¡La recuperaste!');confetti(60)}
    G.xp+=gain;hud();
    burst($('#q'),18);
    floatText($('#ans'),`+${gain} XP`,G.gold?'gold':'');flash('#10B981');
    if(G.gold){Sound.gold();confetti(60);toast('✨ ¡Pregunta dorada! XP x3')}
    if([5,10,15,20,30,40,50].includes(G.streak)){banner(`🔥 ${G.streak} seguidas`);confetti(20+G.streak*4)}
    reward(gain);
  }else{
    G.err++;G.streak=0;G.lock=1;G.wait=true;G.waitFrom=performance.now();
    queue=queue.filter(r=>r.k!==G.cur);
    queue.push({k:G.cur,due:turn+2},{k:G.cur,due:turn+8});
    G.missed.add(G.cur);G.memo='';G.memoDone=false;
    Sound.bad();touchDay(S,new Date());save();
    $('#stage').classList.remove('fire','gold');
    $('#fb').textContent='';
    $('#q').hidden=$('#ans').hidden=true;$('#stage').classList.add('fixing');
    $('#fix').innerHTML=fixHTML(a,b,+G.typed,trick(a,b));$('#fix').hidden=false;slots();say(a,b);
    $('#fix').scrollIntoView({block:'nearest'});
    pips();hud();
  }
}
/* Orden pensado para la memoria: primero y enorme lo correcto; el error, al final y pequeño */
const fixHTML=(a,b,given,tr)=>`
  <p class="eq num"><span class="f"><i class="f1">${a}</i> × <i class="f2">${b}</i></span><span class="is">=</span><span class="r">${a*b}</span></p>
  <p class="say"><b>«${a} por ${b}, ${a*b}»</b><button data-action="say" aria-label="Escuchar otra vez">🔊</button></p>
  <p class="memoTxt">✍️ Escríbela una vez para grabarla</p>
  <div id="slots" class="num"></div>
  <p class="almost">Casi 🙂 antes pusiste ${given}</p>
  <details><summary>💡 Ver truco</summary><p class="mut how">${tr.steps.slice(0,4).join(' · ')}${a!==b?` · Al revés igual: ${b} × ${a}`:''}</p></details>
  <button class="primary go" data-action="continue">Continuar <kbd>Enter ⏎</kbd></button>`;
function say(a,b){
  if(!S.sound||!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(`${a} por ${b}, ${a*b}`);u.lang='es-MX';u.rate=.9;
  speechSynthesis.speak(u);
}
function slots(){
  $('#slots').innerHTML=Array.from({length:String(G.a*G.b).length},(_,i)=>`<i class="${G.memo[i]?'full':''}">${G.memo[i]||''}</i>`).join('');
}
/* Copiar la respuesta correcta es opcional; si sale bien, se premia */
function memo(k){
  if(G.memoDone) return;
  const ans=String(G.a*G.b);
  if(k==='⌫') G.memo=G.memo.slice(0,-1); else if(G.memo.length<ans.length) G.memo+=k;
  slots();
  if(G.memo.length<ans.length) return;
  if(G.memo!==ans){G.memo='';setTimeout(()=>{if(G&&G.wait) slots()},350);return}
  G.memoDone=true;$('#slots').classList.add('done');$('.memoTxt').textContent='✨ ¡Grabada! +5 XP';
  G.xp+=5;Sound.good(1,true);burst($('#slots'),30);reward(5);
}
/* Solo avanza cuando la persona lo pide; la pausa mínima evita saltarlo por un doble toque */
function cont(){
  if(!G||!G.wait||G.paused||performance.now()-G.waitFrom<350) return;
  tick();G.wait=false;advance();
}
/* Puntitos de avance de la ronda */
function pips(){
  const el=$('#pips');el.hidden=G.type!=='count';
  el.innerHTML=el.hidden?'':Array.from({length:G.goal},(_,i)=>{const r=G.log[i];return `<i class="${r?(r.good?'hit':'again'):i===G.log.length?'now':''}"></i>`}).join('');
}
function pause(on){
  if(!G||G.paused===on) return;
  tick(); if(!G) return;
  G.paused=on;$('#pauseScr').hidden=!on;
  if(on) $('#pauseScr button').focus(); else document.activeElement.blur();
}
function finish(quit=false){
  const g=G; abort();
  $('#fb').textContent='';
  const avg=g.times.length?g.times.reduce((a,b)=>a+b,0)/g.times.length:0;
  let extra='';
  if(g.type==='boss'){
    const id=g.boss.id;
    if(g.hits>=g.boss.need){
      const rec=!!g.boss.keys&&(!S.pb[id]||g.elapsed<S.pb[id]);
      if(rec){S.pb[id]=g.elapsed;save()}
      extra=`<p>👑 ¡Jefe derrotado en ${secs(g.elapsed)}! ${rec?'<b>¡Nuevo récord personal!</b>':g.boss.keys?'Récord: '+secs(S.pb[id]):''}</p>`;
      Sound.fanfare();
    }else extra='<p>El jefe sigue en pie. ¡Vuelve a intentarlo!</p>';
  }else if(!quit) Sound.fanfare();
  const box=$(`#v-${g.view} .results`);
  box.innerHTML=`<div class="card"><h2>Resultados de la ronda</h2>${extra}
    ${starsHTML(g)}<p class="num">${g.ok} aciertos · ${g.err} para repasar · ${g.score} puntos${avg?' · '+secs(avg)+' / respuesta':''}</p>
    <p class="num"><b class="xpwin">+<span class="xpn">0</span> XP</b> en esta ronda</p>${reviewHTML(g.log)}<div class="row"><button class="primary" data-action="again">Jugar otra vez</button><button data-action="menu">Volver</button></div></div>${metricsHTML()}`;
  animateRing(box);pbText();countUp(box.querySelector('.xpn'),g.xp,Math.round,1200);
  for(const x of newMedals(S)){S.medals.push(x.id);toast(`${x.icon} Medalla: ${x.name}`)}
  save();
  if(g.ok&&!g.err) banner('💎 ¡Ronda perfecta!');
  if((g.ok&&!g.err&&!quit)||(g.type==='boss'&&g.hits>=g.boss.need)) confetti(220);
}
/* Repaso de la ronda: primero las falladas */
function reviewHTML(log){
  const li=r=>r.good?`<li class="num">✓ ${r.a} × ${r.b} = <b>${r.a*r.b}</b></li>`
    :`<li class="num again"><span class="eqs">${r.a} × ${r.b} = <b>${r.a*r.b}</b></span><small>pusiste ${r.given}</small></li>`;
  const bad=log.filter(r=>!r.good), good=log.filter(r=>r.good);
  return log.length?`<ul class="review">${[...bad,...good].map(li).join('')}</ul>`:'';
}
/* 3 estrellas sin fallos, 2 desde 80 %, 1 desde 50 % */
function starsHTML(g){
  if(g.asked<5) return '';
  const p=g.ok/g.asked, k=p===1?3:p>=.8?2:p>=.5?1:0;
  return `<p class="stars" aria-label="${k} de 3 estrellas">${[0,1,2].map(i=>`<span class="${i<k?'got':''}" style="animation-delay:${i*.25}s">★</span>`).join('')}</p>`;
}
const stageEl=$('#stage');
$('#pad').innerHTML=['1','2','3','4','5','6','7','8','9','⌫','0','⏎'].map(k=>`<button data-key="${k}" aria-label="${k==='⌫'?'Borrar':k==='⏎'?'Enviar':k}">${k}</button>`).join('');
$('#pad').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-key]');if(b){e.preventDefault();press(b.dataset.key)}});
$('#pad').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b&&e.detail===0)press(b.dataset.key)});

/* ===== Métricas ===== */
let top3=[];
function metricsHTML(){
  const keys=allKeys(), ok=mastered(keys), pct=ok/keys.length*100;
  const done=keys.filter(k=>S.facts[k]);
  const timed=done.filter(speedOf);
  const avg=timed.length?timed.reduce((s,k)=>s+speedOf(k),0)/timed.length:0;
  const fast=[...timed].sort((x,y)=>speedOf(x)-speedOf(y)).slice(0,3);
  top3=hardest(3);
  const li=k=>{const [a,b]=parse(k),sp=speedOf(k);return `<li class="num">${a} × ${b} = ${a*b} ${sp?'· '+secs(sp):''}</li>`};
  return `<div class="stats">
  <div class="card"><h2>Dominio global</h2>
    <svg class="ring" viewBox="0 0 120 120" aria-label="${Math.round(pct)} por ciento de dominio">
      <circle cx="60" cy="60" r="50" fill="none" stroke="var(--none)" stroke-width="12"/>
      <circle class="arc" data-p="${pct}" cx="60" cy="60" r="50" fill="none" stroke="var(--ok)" stroke-width="12" stroke-dasharray="314.16" stroke-dashoffset="314.16" transform="rotate(-90 60 60)"/>
      <text class="pct" x="60" y="68" text-anchor="middle" fill="var(--tx)" font-size="24" font-weight="800">0%</text>
    </svg>
    <p class="mut">${ok} de ${keys.length} operaciones distintas (7×8 y 8×7 cuentan como una) · Velocidad media: ${avg?secs(avg)+' / respuesta':'sin datos'}</p></div>
  <div class="card"><h2>🚀 Más rápidas</h2><ol>${fast.map(li).join('')||'<li>Aún sin datos</li>'}</ol></div>
  <div class="card"><h2>🎯 A reforzar</h2><ol>${top3.map(li).join('')||'<li>Nada pendiente por ahora</li>'}</ol>
    ${top3.length?`<div class="row"><button class="primary" data-action="top3">Practicar solo estas ${top3.length} ahora</button></div>`:''}</div>
  </div>`;
}
function animateRing(root){
  const arc=root.querySelector('.arc'), txt=root.querySelector('.pct'), p=+arc.dataset.p;
  countUp({set textContent(v){txt.textContent=Math.round(v)+'%';arc.setAttribute('stroke-dashoffset',314.16*(1-v/100))}},p,v=>v,1000);
}
function renderStats(){
  const v=$('#v-stats');
  v.innerHTML=`<div class="card"><h2>Hoy</h2><p class="num">${dueText()}</p>
    <div class="row"><button class="primary" data-action="review">🔁 Repasar lo pendiente</button></div></div>`
    +`<div class="card"><h2>🏅 Medallas ${S.medals.length}/${MEDALS.length}</h2><div class="medals">${MEDALS.map(m=>`<span class="${S.medals.includes(m.id)?'got':''}">${m.icon}<small>${m.name}</small></span>`).join('')}</div></div>`
    +metricsHTML()+`<div class="card"><p class="num">Racha máxima: ${S.maxStreak} · Respuestas para aprender: ${S.errors.length}</p>
    <div class="row"><button data-action="export">⬇ Exportar progreso</button><button data-action="reset">Reiniciar progreso</button></div></div>
  <div class="card"><h2>📚 Método de estudio</h2>
    <ul>
      <li><b>Recuperar, no releer:</b> escribir la respuesta de memoria funciona mejor que repasar la tabla en pasivo.</li>
      <li><b>Espaciar:</b> repasar un hecho en días distintos retiene más que repetirlo todo seguido.</li>
      <li><b>Entender antes de cronometrar:</b> usa el 10 como referencia y las propiedades (7×8 = 8×7); cuando aciertes con seguridad, practica la velocidad.</li>
      <li><b>Sesiones cortas:</b> 2–10 minutos, varias veces por semana.</li>
    </ul>
    <p class="mut">Fuentes: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9385657" target="_blank" rel="noopener">estudio de 2022 en adultos</a> · <a href="https://www.psychologicalscience.org/news/2025-april-pspi-math.html" target="_blank" rel="noopener">McNeil et al., 2025</a> · <a href="https://www.edweek.org/teaching-learning/4-research-backed-tips-for-mastering-math-facts/2026/01" target="_blank" rel="noopener">EdWeek, 2026</a>. Detalles en METODO.md.</p></div>`;
  animateRing(v);
}

/* ===== Navegación y controles ===== */
let view='map';
function show(name){
  if(G&&G.view!==name) pause(true);
  view=name;
  document.body.classList.toggle('playing',!!G&&G.view===name);
  $$('.view').forEach(v=>v.hidden=v.id!=='v-'+name);
  $$('[data-view]').forEach(b=>b.setAttribute('aria-selected',b.dataset.view===name));
  if(name==='map') renderMap();
  if(name==='lab') renderLab();
  if(name==='stats') renderStats();
  if(name==='train') $('#v-train .dueTxt').textContent=dueText();
  if(name==='boss') bossInfo();
  if(name==='train'||name==='boss') $(`#v-${name} .setup`).hidden=!!(G&&G.view===name)||!!$(`#v-${name} .results`).innerHTML;
}
function focusOpts(){
  const v=$('#focus').value;
  if(v[0]==='t'){const t=+v.slice(1);return {pool:tableKeys(t,S.range),table:t}}
  if(v[0]==='b') return {pool:blockKeys(v.slice(1),S.range)};
  return {pool:allKeys()};
}
const actions={
  startTime:()=>start('train','time',focusOpts()),
  startCount:()=>start('train','count',focusOpts()),
  startBoss:()=>{
    const boss=bossSet(), pool=boss.keys||hardest(8);
    if(!boss.keys&&pool.length<4){toast('Practica un poco más para desbloquear este jefe.');return}
    start('boss','boss',{pool,boss});
  },
  review:()=>{
    const pool=dueNow();
    if(!pool.length){toast('✅ No tienes repasos pendientes.');return}
    start('train','count',{pool,goal:Math.min(20,pool.length)});
  },
  block:el=>start('train','count',{pool:blockKeys(el.dataset.block,S.range)}),
  top3:()=>start('train','count',{pool:[...top3],goal:10}),
  cellPractice:()=>{
    const [a,b]=sel, pool=[...new Set([b-1,b,b+1].filter(x=>x>=1&&x<=S.range).map(x=>key(a,x)))];
    start('train','count',{pool,goal:10});
  },
  cellLab:()=>{$('#selA').value=sel[0];$('#selB').value=sel[1];show('lab')},
  continue:()=>cont(),
  say:()=>say(G.a,G.b),
  pause:()=>pause(true),
  resume:()=>pause(false),
  quit:()=>finish(true),
  again:()=>start(...lastStart),
  menu:()=>{$(`#v-${view} .results`).innerHTML='';show(view)},
  export:()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
    a.download='progreso-tablas.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },
  reset:()=>{
    if(!confirm('¿Borrar todo tu progreso? No se puede deshacer.')) return;
    S={...freshState(),theme:S.theme,sound:S.sound,range:S.range};queue=[];
    if(G) abort();
    $$('.results').forEach(e=>e.innerHTML='');save();header();renderStats();
  }
};
$('#rangeSel').onchange=e=>{
  S.range=+e.target.value;save();
  if(G) abort();
  queue=[];top3=[];lastStart=null;
  $$('.results').forEach(x=>x.innerHTML='');
  fillSelects();header();show(view);
};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-action],[data-view]'); if(!t) return;
  if(t.dataset.view) show(t.dataset.view); else actions[t.dataset.action](t);
});
document.addEventListener('pointerdown',e=>{if(e.target.closest('button'))Sound.click()});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  const tab=e.target.closest('[data-view]');
  if(tab&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    const all=$$('[data-view]'), n=all[(all.indexOf(tab)+(e.key==='ArrowRight'?1:all.length-1))%all.length];
    n.focus();show(n.dataset.view);e.preventDefault();return;
  }
  if(G&&G.view===view){
    if(e.key==='Escape'){e.preventDefault();pause(!G.paused)}
    else if(/^\d$/.test(e.key)){e.preventDefault();if(!e.repeat){Sound.click();press(e.key)}}
    else if(e.key==='Backspace'){e.preventDefault();press('⌫')}
    else if(e.key==='Enter'&&!e.target.closest('[data-action],[data-view]')){e.preventDefault();if(!e.repeat)press('⏎')}
    return;
  }
  if(view==='lab'&&e.key.startsWith('Arrow')&&e.target.tagName!=='SELECT'){
    e.preventDefault();
    const s=$(e.key==='ArrowUp'||e.key==='ArrowDown'?'#selA':'#selB');
    const d=e.key==='ArrowUp'||e.key==='ArrowRight'?1:-1;
    s.value=Math.min(20,Math.max(1,+s.value+d));renderLab();
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
addEventListener('resize',()=>$('#mirror').innerHTML='');
$('#soundBtn').onclick=()=>{S.sound=!S.sound;save();header();Sound.click()};
$('#themeBtn').onclick=()=>{
  const v=$('#veil');v.style.background=getComputedStyle(document.body).backgroundColor;
  S.theme=S.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=S.theme;save();
  v.animate([{opacity:1},{opacity:0}],350);
};

// Instalable y sin conexión cuando se abre desde la web (no aplica al abrir el archivo)
if(location.protocol==='https:'&&'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
document.documentElement.dataset.theme=S.theme;
$('#rangeSel').value=S.range;
fillSelects();header();show('map');
