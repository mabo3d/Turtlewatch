export function normalize(raw,min,max,step){
 if(typeof raw==='string' && !raw.trim()) throw Error('Leere Eingabe');
 const n=Number(raw); if(![n,min,max,step].every(Number.isFinite)||step<=0||max<min)throw Error('Ungültiger Wert');
 const k=Math.round((Math.min(max,Math.max(min,n))-min)/step);
 return Number(Math.min(max,Math.max(min,min+k*step)).toPrecision(12));
}
export function options(select,items,selected=''){
 select.replaceChildren(...items.map(({value,label})=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;}));
 if(items.some(i=>i.value===selected))select.value=selected;
}
export function numericControl(root,{id,label,min,max,step,original,unit='',onChange}){
 const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 const range=make('input'),num=make('input'),lock=make('input'),reset=make('button','Zurücksetzen'),out=make('output');
 range.type='range';num.type='number';lock.type='checkbox';range.id=id+'-range';num.id=id+'-number';lock.id=id+'-lock';
 for(const e of [range,num]){e.min=min;e.max=max;e.step=step;}
 const labelFor=(e,t)=>{const l=make('label',t);l.htmlFor=e.id;return l;};
 let value=original;function sync(){range.value=num.value=String(value);out.textContent=`${value} ${unit} · Original: ${original} ${unit}`;onChange(value);}
 function update(raw){if(lock.checked)return;try{value=normalize(raw,min,max,step);}catch{}sync();}
 range.addEventListener('input',()=>update(range.value));num.addEventListener('change',()=>update(num.value));
 lock.addEventListener('change',()=>{range.disabled=num.disabled=reset.disabled=lock.checked;});reset.addEventListener('click',()=>update(original));
 root.append(labelFor(range,label),range,labelFor(num,'Numerischer Wert'),num,labelFor(lock,'Wert sperren'),lock,reset,out);sync();
}
