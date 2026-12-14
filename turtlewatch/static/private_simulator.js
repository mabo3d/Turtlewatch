// Local-only educational exposure model. It is intentionally not a
// physiological, diagnostic or dosage-recommendation model.
const HALF_LIFE_HOURS={t4:24*7,t3:24};
function finite(value,name,min=0,max=100000){const n=Number(value);if(!Number.isFinite(n)||n<min||n>max)throw new Error(`${name} ist ungültig.`);return n;}
const FACTOR_RULES=[
 {terms:['calcium','kalzium','eisen','iron','magnesium','antazid','binder'],kind:'absorption',t4:.75,t3:.75,level:'mittel',message:'Kann die Aufnahme von Schilddrüsenmedikamenten vermindern; Abstand und Präparat prüfen.'},
 {terms:['kaffee','coffee','soja','soy','ballaststoff','fiber','faser'],kind:'absorption',t4:.9,t3:.9,level:'niedrig',message:'Möglicher Einnahme-/Resorptionseinfluss; Menge und Abstand dokumentieren.'},
 {terms:['biotin'],kind:'measurement',t4:1,t3:1,level:'hoch',message:'Kann Schilddrüsen-Laborassays verfälschen; keine echte Hormonwirkung simuliert.'},
 {terms:['ppi','omeprazol','pantoprazol'],kind:'absorption',t4:.9,t3:.9,level:'niedrig',message:'Möglicher Resorptionseinfluss durch veränderte Magensäure.'},
 {terms:['schlaf','sleep','stress','belastung'],kind:'wellbeing',t4:1,t3:1,level:'beobachtung',message:'Kann Schlaf, Energie oder Symptomwahrnehmung beeinflussen; keine direkte Hormonwirkung angenommen.'},
 {terms:['sport','bewegung','exercise'],kind:'wellbeing',t4:1,t3:1,level:'beobachtung',message:'Aktivität wird als Verlaufskontext aufgezeichnet, nicht als Medikamentenwirkung.'}
];
function factorRule(name=''){const lower=String(name).trim().toLowerCase();return FACTOR_RULES.find(r=>r.terms.some(term=>lower.includes(term)));}
export function evaluateFactors(factors=[]){
 if(!Array.isArray(factors))throw new Error('Einflüsse müssen eine Liste sein.');
 return factors.map((raw,index)=>{
  const name=String(raw?.name??'').trim();if(!name||name.length>120)throw new Error(`Einfluss ${index+1} benötigt einen Namen.`);
  const start=finite(raw?.startHour??0,`Startzeit von ${name}`,0,8760),duration=finite(raw?.durationHours??1,`Dauer von ${name}`,0,8760),magnitude=finite(raw?.magnitude??1,`Menge von ${name}`,0,100000);
  const rule=factorRule(name);return {id:String(raw?.id||`factor-${index+1}`),type:['medication','food','activity'].includes(raw?.type)?raw.type:'other',name,startHour:start,durationHours:duration,magnitude,unit:String(raw?.unit||''),classification:rule?.kind||'unknown',evidenceLevel:rule?.level||'unbekannt',t4Multiplier:rule?.t4??1,t3Multiplier:rule?.t3??1,message:rule?.message||'Keine belastbare Regel für diesen Eintrag; nur als Kontext berücksichtigt.'};
 });
}
export function simulatePrivate({t4Dose=0,t3Dose=0,intervalHours=24,durationHours=168,factors=[]}={}){
 const t4=finite(t4Dose,'LT4-Menge'),t3=finite(t3Dose,'LT3-Menge'),interval=finite(intervalHours,'Intervall',1,720),duration=finite(durationHours,'Zeitraum',1,8760);
 const evaluated=evaluateFactors(factors),points=[];let amount4=0,amount3=0;
 for(let hour=0;hour<=duration;hour++){
  if(hour>0){amount4*=Math.pow(.5,1/HALF_LIFE_HOURS.t4);amount3*=Math.pow(.5,1/HALF_LIFE_HOURS.t3);}
  if(hour%interval===0){amount4+=t4;amount3+=t3;}
  const active=evaluated.filter(f=>hour>=f.startHour&&hour<=f.startHour+f.durationHours);
  const absorption=active.filter(f=>f.classification==='absorption').reduce((a,f)=>a*Math.pow(f.t4Multiplier,Math.min(1,f.magnitude||1)),1);
  const t4Effective=amount4*absorption,t3Effective=amount3*active.filter(f=>f.classification==='absorption').reduce((a,f)=>a*Math.pow(f.t3Multiplier,Math.min(1,f.magnitude||1)),1);
  const wellbeing=active.filter(f=>f.classification==='wellbeing').length;
  points.push({hour,t4_nominal:Number(amount4.toFixed(8)),t3_nominal:Number(amount3.toFixed(8)),combined_nominal:Number((amount4+amount3).toFixed(8)),t4_effective_nominal:Number(t4Effective.toFixed(8)),t3_effective_nominal:Number(t3Effective.toFixed(8)),interaction_count:active.filter(f=>f.classification==='absorption').length,context_count:active.length,wellbeing_context:wellbeing});
 }
 return {model:'private-nominal-exposure-with-context-v2',clinical_ready:false,forecast:null,factors:evaluated,points,assumptions:['Nur mathematische Ein-Kompartiment-Näherung','Bekannte Resorptionshinweise werden als Szenario-Multiplikatoren verwendet, nicht als individuelle Pharmakokinetik','Unbekannte Benutzerfaktoren bleiben Kontext und verändern keine Hormonwerte'],limitations:['Nicht zur Dosisfindung oder Therapieänderung geeignet','Keine Berechnung von TSH, fT4, fT3, Antikörpern, Psyche oder Therapiebedarf','Einflussstärken sind qualitative Testannahmen und keine patientenspezifischen Prozentwerte','Biotin markiert nur ein mögliches Messproblem und verändert keine physiologische Kurve'],warnings:evaluated.map(f=>`${f.name}: ${f.message}`)};
}
