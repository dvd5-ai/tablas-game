'use strict';
/* Explicación paso a paso de a×b (factores de 1 a 20).
   x = factor que se descompone, parts = sus partes, ghost = bloques punteados de ayuda */
function trick(a,b){
  const p=a*b, has=n=>a===n||b===n, other=n=>a===n?b:a;
  const make=(name,x,parts,steps,ghost=0)=>{if(a===b)steps.push(`Cuadrado perfecto: la figura mide ${a} × ${a}.`);return{name,x,parts,steps,ghost}};
  let m;
  if(has(1)){m=other(1);return make('Tabla del 1: identidad',1,[1],[`Un solo grupo de ${m}.`,`El número no cambia: ${p}.`])}
  if(has(10)){m=other(10);return make('Tabla del 10: añade un cero',10,[10],[`Toma el ${m}.`,`Ponle un cero al final: ${p}.`])}
  if(has(9)){
    m=other(9);const steps=[`10 × ${m} = ${10*m}`,`Quita un grupo (punteado): ${10*m} − ${m} = ${p}`];
    if(m<=10) steps.push(`Comprueba: las cifras de ${p} suman 9.`);
    return make('Tabla del 9: diez menos uno',9,[9],steps,1);
  }
  if(has(5)){m=other(5);return make('Tabla del 5: la mitad de 10',5,[5],[`10 × ${m} = ${10*m} (con la parte punteada)`,`La mitad de ${10*m} es ${p}.`],5)}
  if(has(2)){m=other(2);return make('Tabla del 2: el doble',2,[1,1],[`${m} + ${m} = ${p}`])}
  if(has(4)){m=other(4);return make('Tabla del 4: doble del doble',4,[2,2],[`Número: ${m}`,`Doble: ${2*m}`,`Doble otra vez: ${p}`])}
  if(has(11)){m=other(11);return make('Tabla del 11',11,[10,1],[`10 × ${m} = ${10*m}`,`Suma otro ${m}: ${p}`,...(m<10?[`Atajo: repite el dígito: ${m}${m}`]:[])])}
  if(has(12)){m=other(12);return make('Tabla del 12: diez más dos',12,[10,2],[`10 × ${m} = ${10*m}`,`2 × ${m} = ${2*m}`,`${10*m} + ${2*m} = ${p}`])}
  if(has(3)){m=other(3);return make('Tabla del 3: doble más uno',3,[2,1],[`Doble de ${m}: ${2*m}`,`Suma otro ${m}: ${p}`])}
  if(has(20)){m=other(20);return make('Tabla del 20: el doble y un cero',20,[10,10],[`Doble de ${m}: ${2*m}`,`Ponle un cero al final: ${p}.`])}
  const k=Math.min(a,b); m=Math.max(a,b);
  const base=m>12?10:5, r=m-base;
  const steps=[`Parte el ${m} en ${base} + ${r}.`,`${base} × ${k} = ${base*k}`,`${r} × ${k} = ${r*k}`,`${base*k} + ${r*k} = ${p}`];
  if(k===7&&m===8) steps.push('Truco 5-6-7-8: 56 = 7 × 8');
  return make(m>12?'Diez y el resto':'Divide y vencerás',m,[base,r],steps);
}
