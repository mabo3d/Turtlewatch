// Synthetic Hashimoto-context scenario generator and rule-based comparison.
// This module deliberately does not diagnose, forecast, infer treatment needs,
// or turn qualitative evidence into numeric patient-specific parameters.

export const HASHIMOTO_RULE_VERSION='hashimoto-synthetic-rules-v1';

export const HASHIMOTO_TEST_RANGES=Object.freeze({
 TSH:Object.freeze({low:0.4,high:4.0,unit:'mIU/L'}),
 fT4:Object.freeze({low:12,high:22,unit:'pmol/L'}),
 fT3:Object.freeze({low:3.1,high:6.8,unit:'pmol/L'}),
 antiTPO:Object.freeze({low:0,high:500,unit:'IU/mL'}),
 antiTG:Object.freeze({low:0,high:500,unit:'IU/mL'})
});

// These are fictional profiles. They are scenario labels, not demographic or
// medical assumptions about real people.
export const HASHIMOTO_PROFILES=Object.freeze([
 {id:'person-a',name:'Fiktive Person A',age:34,note:'synthetischer Hashimoto-Kontext',offset:0},
 {id:'person-b',name:'Fiktive Person B',age:52,note:'synthetischer Hashimoto-Kontext',offset:0.35},
 {id:'person-c',name:'Fiktive Person C',age:27,note:'synthetischer Hashimoto-Kontext',offset:-0.25}
]);

export const HASHIMOTO_PATTERNS=Object.freeze([
 {id:'balanced',label:'Ausgeglichenes Testmuster',description:'Alle drei Regelkreiswerte liegen innerhalb der synthetischen Testgrenzen.',factors:[]},
 {id:'low-hormone',label:'Niedrige freie Werte / hoher Steuerwert',description:'Synthetisch konsistentes Richtungsmuster: TSH über, fT4 und fT3 unter Testgrenze.',factors:[]},
 {id:'absorption-context',label:'Resorptions-Kontext',description:'Synthetisches Muster mit dokumentiertem Einnahme-/Aufnahmekontext.',factors:[{name:'Calcium zeitnah',type:'food'},{name:'Eisen zeitnah',type:'medication'},{name:'Kaffee zeitnah',type:'food'}]},
 {id:'assay-context',label:'Messmethoden-Kontext',description:'Synthetisches Muster mit Biotin als möglichem Laborassay-Kontext.',factors:[{name:'Biotin',type:'medication'}]},
 {id:'conversion-context',label:'Iod-/Amiodaron-Kontext',description:'Synthetisches Muster mit einem dokumentierten, aber nicht quantifizierten Kontextfaktor.',factors:[{name:'Amiodaron',type:'medication'},{name:'Iodhaltiger Kontext',type:'other'}]},
 {id:'estrogen-context',label:'Östrogen-Kontext',description:'Synthetisches Muster mit dokumentiertem Östrogen-Kontext.',factors:[{name:'Östrogenhaltige Therapie',type:'medication'}]},
 {id:'discordant',label:'Widersprüchliches Testmuster',description:'Synthetische Werte überschreiten Testgrenzen in eine nicht zusammenpassende Richtung.',factors:[]}
]);

const BASE_VALUES={
 balanced:{TSH:2.1,fT4:17.2,fT3:4.8,antiTPO:240,antiTG:90},
 'low-hormone':{TSH:8.6,fT4:9.2,fT3:2.7,antiTPO:680,antiTG:320},
 'absorption-context':{TSH:6.4,fT4:10.8,fT3:3.2,antiTPO:410,antiTG:180},
 'assay-context':{TSH:0.12,fT4:27.1,fT3:5.8,antiTPO:260,antiTG:110},
 'conversion-context':{TSH:3.8,fT4:24.0,fT3:2.6,antiTPO:520,antiTG:240},
 'estrogen-context':{TSH:4.8,fT4:11.6,fT3:3.5,antiTPO:300,antiTG:140},
 discordant:{TSH:7.1,fT4:24.4,fT3:3.3,antiTPO:360,antiTG:160}
};

const FACTOR_RULES=Object.freeze([
 {terms:['calcium','kalzium'],kind:'absorption',factIds:['eta-calcium','calcium'],title:'Calcium / Aufnahme',text:'Die Wissensbasis beschreibt eine mögliche Beeinträchtigung der LT4-Aufnahme und einen zu prüfenden zeitlichen Abstand. Der Simulator rechnet daraus keine individuelle Prozentänderung.',evidence:'qualitativ'},
 {terms:['eisen','iron'],kind:'absorption',factIds:['eta-iron','iron'],title:'Eisen / Aufnahme',text:'Die Wissensbasis beschreibt eine mögliche Beeinträchtigung der LT4-Aufnahme und einen zu prüfenden zeitlichen Abstand. Der Simulator rechnet daraus keine individuelle Prozentänderung.',evidence:'qualitativ'},
 {terms:['kaffee','coffee'],kind:'absorption',factIds:['eta-coffee'],title:'Kaffee / Einnahmekontext',text:'Die Wissensbasis führt einen zu prüfenden Abstand bei Kaffee auf. Der Simulator kennzeichnet nur den Kontext.',evidence:'qualitativ'},
 {terms:['soja','soy'],kind:'absorption',factIds:['henning50-soy','soy'],title:'Soja / Aufnahme',text:'Die Wissensbasis beschreibt einen möglichen Einfluss auf die intestinale Aufnahme. Stärke und individuelle Relevanz werden nicht berechnet.',evidence:'qualitativ'},
 {terms:['ppi','omeprazol','pantoprazol'],kind:'absorption',factIds:['henning50-ppi','ppi'],title:'PPI / Magen-pH-Kontext',text:'Die Wissensbasis beschreibt einen möglichen Aufnahmeeinfluss über veränderten Magen-pH; der Kontext bleibt offen.',evidence:'qualitativ'},
 {terms:['biotin'],kind:'assay',factIds:['henning50-biotin','biotin'],title:'Biotin / Laborassay',text:'Die Wissensbasis beschreibt eine mögliche Messinterferenz. Das verändert im Simulator keinen physiologischen Wert.',evidence:'assay'},
 {terms:['amiodaron'],kind:'function-context',factIds:['henning50-iodine-thyroid'],title:'Amiodaron / Umwandlungskontext',text:'Die Wissensbasis nennt mögliche Veränderungen der Schilddrüsenfunktion und eine mögliche Beeinträchtigung der T4-zu-T3-Umwandlung. Es wird keine Richtung oder Stärke berechnet.',evidence:'qualitativ'},
 {terms:['iod','jod','kontrast'],kind:'function-context',factIds:['henning50-iodine-thyroid'],title:'Iodhaltiger Kontext',text:'Die Wissensbasis beschreibt mögliche Veränderungen in beide Richtungen. Der Simulator kann daraus keine persönliche Ursache ableiten.',evidence:'qualitativ'},
 {terms:['östrogen','estrogen'],kind:'hormone-context',factIds:['henning50-estrogen'],title:'Östrogen / Hormonkontext',text:'Die Wissensbasis nennt einen möglichen Mehrbedarf-Kontext. Es wird keine Dosis- oder Bedarfsaussage erzeugt.',evidence:'qualitativ'}
]);

function finite(value,name){const n=Number(value);if(!Number.isFinite(n))throw new Error(`${name} ist nicht numerisch.`);return n;}
function hashSeed(value){let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function random(seed){let state=hashSeed(seed)||1;return()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};}
function round(value,digits=2){const factor=10**digits;return Math.round(value*factor)/factor;}
function profileOf(id){return HASHIMOTO_PROFILES.find(x=>x.id===id)||HASHIMOTO_PROFILES[0];}
function patternOf(id){return HASHIMOTO_PATTERNS.find(x=>x.id===id)||HASHIMOTO_PATTERNS[0];}
function state(value,range){return value<range.low?'low':value>range.high?'high':'normal';}
function directionKey(values){return [state(values.TSH,HASHIMOTO_TEST_RANGES.TSH),state(values.fT4,HASHIMOTO_TEST_RANGES.fT4),state(values.fT3,HASHIMOTO_TEST_RANGES.fT3)].join('|');}

function factorRule(name){const lower=String(name||'').trim().toLowerCase();return FACTOR_RULES.find(rule=>rule.terms.some(term=>lower.includes(term)));}
export function evaluateHashimotoFactors(factors=[]){
 if(!Array.isArray(factors))throw new Error('Kontextfaktoren müssen eine Liste sein.');
 return factors.map((raw,index)=>{
  const name=String(raw?.name??'').trim();if(!name||name.length>120)throw new Error(`Kontextfaktor ${index+1} benötigt einen Namen.`);
  const rule=factorRule(name);
  return {id:String(raw?.id||`factor-${index+1}`),name,type:['medication','food','activity','other'].includes(raw?.type)?raw.type:'other',classification:rule?.kind||'unknown',title:rule?.title||'Unbekannter Kontext',message:rule?.text||'Für diesen Eintrag ist keine Regel in der aktuellen Wissensbasis hinterlegt.',evidence:rule?.evidence||'unknown',fact_ids:rule?.factIds||[]};
 });
}

function valuesFor(pattern,profile,rng){
 const base=BASE_VALUES[pattern.id]||BASE_VALUES.balanced, offset=profile.offset;
 const jitter=(value,scale)=>value+(rng()-.5)*scale+offset*(scale/2);
 return {TSH:round(Math.max(.01,jitter(base.TSH,pattern.id==='balanced'?0.45:0.7)),2),fT4:round(Math.max(.01,jitter(base.fT4,pattern.id==='balanced'?1.6:2.2)),2),fT3:round(Math.max(.01,jitter(base.fT3,pattern.id==='balanced'?.7:1.0)),2),antiTPO:round(Math.max(0,jitter(base.antiTPO,pattern.id==='balanced'?50:90)),0),antiTG:round(Math.max(0,jitter(base.antiTG,pattern.id==='balanced'?35:60)),0)};
}

export function generateHashimotoScenario({profileId='person-a',patternId='balanced',seed=Date.now()}={}){
 const profile=profileOf(profileId),pattern=patternOf(patternId),rng=random(seed),values=valuesFor(pattern,profile,rng),factors=evaluateHashimotoFactors(pattern.factors);
 return {id:`hashimoto-${hashSeed(`${seed}-${profile.id}-${pattern.id}`).toString(16)}`,rule_version:HASHIMOTO_RULE_VERSION,synthetic:true,clinical_ready:false,created_at:new Date().toISOString(),seed:String(seed),profile:{id:profile.id,name:profile.name,age:profile.age,note:profile.note},pattern:{id:pattern.id,label:pattern.label,description:pattern.description},values,units:Object.fromEntries(Object.entries(HASHIMOTO_TEST_RANGES).map(([key,range])=>[key,range.unit])),test_ranges:HASHIMOTO_TEST_RANGES,factors};
}

function patternFinding(values){
 const key=directionKey(values);
 const texts={
  'normal|normal|normal':{status:'coherent',title:'Synthetisches Basismuster',text:'Die drei Regelkreiswerte liegen innerhalb der ausdrücklich synthetischen Testgrenzen.'},
  'high|low|low':{status:'coherent',title:'Richtungskonsistentes Testmuster',text:'TSH liegt über, fT4 und fT3 liegen unter den synthetischen Testgrenzen. Das ist eine interne Musterbeschreibung und keine Diagnose.'},
  'low|high|normal':{status:'coherent',title:'Richtungskonsistentes Testmuster',text:'TSH liegt unter und fT4 über der synthetischen Testgrenze; fT3 liegt innerhalb der Testgrenze. Das ist eine interne Musterbeschreibung und keine Diagnose.'},
  'high|low|normal':{status:'coherent',title:'Teilweise richtungskonsistentes Testmuster',text:'TSH liegt über und fT4 unter der synthetischen Testgrenze; fT3 bleibt innerhalb der Testgrenze. Die Abweichung von fT3 wird nicht ursächlich erklärt.'}
 };
 return texts[key]||{status:'discordant',title:'Widersprüchliche Testkonstellation',text:`Die Zustände ${key} passen nicht zu einem der hinterlegten synthetischen Vergleichsmuster. Messzeitpunkt, Einheiten, Kontext und Quellen sollten geprüft werden; der Simulator entscheidet keine Ursache.`};
}

export function analyzeHashimotoScenario(scenario){
 if(!scenario||scenario.synthetic!==true)throw new Error('Nur synthetische Hashimoto-Szenarien dürfen analysiert werden.');
 const values=scenario.values||{},required=['TSH','fT4','fT3'],errors=[];
 for(const key of required){try{finite(values[key],key);}catch(error){errors.push(error.message);}}
 if(errors.length)return {rule_version:HASHIMOTO_RULE_VERSION,clinical_ready:false,status:'not_evaluable',errors,findings:[],possible_contexts:[],unassessed:['antiTPO','antiTG'],comparison:null};
 const pattern=patternFinding(values),factors=evaluateHashimotoFactors(scenario.factors||[]),findings=[{kind:'pattern',severity:pattern.status==='discordant'?'review':'observation',...pattern}];
 const possibleContexts=factors.filter(f=>f.classification!=='unknown').map(f=>({title:f.title,classification:f.classification,text:f.message,evidence:f.evidence,fact_ids:f.fact_ids}));
 if(!possibleContexts.length)findings.push({kind:'context',severity:'unknown',title:'Kein regelbasierter Kontextfaktor',text:'Für dieses Szenario ist kein in der aktuellen Wissensbasis verknüpfter Kontextfaktor ausgewählt. Weitere Ursachen werden nicht modelliert.'});
 else for(const context of possibleContexts)findings.push({kind:'context',severity:'evidence',...context});
 findings.push({kind:'scope',severity:'unknown',title:'Antikörper nur angezeigt',text:'anti-TPO und anti-Tg werden als synthetische Messwerte dargestellt, aber in dieser Version nicht diagnostisch oder richtungsentscheidend interpretiert.'});
 return {rule_version:HASHIMOTO_RULE_VERSION,clinical_ready:false,status:pattern.status,pattern_key:directionKey(values),findings,possible_contexts:possibleContexts,unassessed:['antiTPO','antiTG'],limits:['Testgrenzen sind keine Laborreferenzen.','Qualitative Quellenhinweise werden nicht in individuelle Prozentwerte oder Prognosen umgerechnet.','Keine Diagnose, Therapie-, Dosis- oder Bedarfsentscheidung.','Stimmigkeit bedeutet nur Regelkonsistenz innerhalb dieses synthetischen Testmodells.']};
}

export function compareHashimotoScenarios(current,other){
 if(!current||!other) return {available:false,rows:[]};
 const rows=Object.keys(HASHIMOTO_TEST_RANGES).map(analyte=>{const currentValue=finite(current.values?.[analyte],analyte),otherValue=finite(other.values?.[analyte],analyte);return {analyte,current:currentValue,other:otherValue,delta:round(currentValue-otherValue,2),unit:HASHIMOTO_TEST_RANGES[analyte].unit};});
 return {available:true,current_id:current.id,other_id:other.id,rows};
}

export const HASHIMOTO_PACKAGE_KEYS=Object.freeze(Object.keys(HASHIMOTO_TEST_RANGES));

function packageValues(scenario){
 if(!scenario||scenario.synthetic!==true)throw new Error('Nur synthetische Gesamtpakete dürfen verglichen werden.');
 return Object.fromEntries(HASHIMOTO_PACKAGE_KEYS.map(key=>[key,finite(scenario.values?.[key],key)]));
}

function packageDistance(actual,candidate){
 const a=packageValues(actual),b=packageValues(candidate);
 const squared=HASHIMOTO_PACKAGE_KEYS.map(key=>{const range=HASHIMOTO_TEST_RANGES[key],span=Math.max(range.high-range.low,1);return ((a[key]-b[key])/span)**2;});
 return Math.sqrt(squared.reduce((sum,value)=>sum+value,0)/squared.length);
}

function normalizedPackage(scenario){
 const values=packageValues(scenario);
 return HASHIMOTO_PACKAGE_KEYS.map(analyte=>{const range=HASHIMOTO_TEST_RANGES[analyte],position=(values[analyte]-range.low)/Math.max(range.high-range.low,1);return {analyte,value:values[analyte],unit:range.unit,position,plot_position:Math.max(0,Math.min(1,position))};});
}

// Overlay-ready data for the comparison graph. Raw values remain available;
// positions are only normalized to the synthetic test limits for plotting.
export function overlayHashimotoPackages(actual,candidate,reference=null){
 if(!actual||!candidate)return {available:false,analytes:[],series:[]};
 return {available:true,analytes:HASHIMOTO_PACKAGE_KEYS,series:[{id:'actual',label:'Ist-Zustand',color:'#dc2626',values:normalizedPackage(actual)},{id:'candidate',label:'Vergleichskandidat',color:'#16a34a',values:normalizedPackage(candidate)},{id:'reference',label:'Ähnlichstes Gesamtpaket',color:'#2563eb',values:normalizedPackage(reference||candidate)}]};
}

// Compares complete value packages. The score is a normalized mathematical
// similarity only; it is not medical suitability, probability, or diagnosis.
export function compareHashimotoPackages(actual,candidate,reference=null){
 if(!actual||!candidate)return {available:false,rows:[],distance:null};
 const a=packageValues(actual),b=packageValues(candidate),r=reference?packageValues(reference):null;
 const rows=HASHIMOTO_PACKAGE_KEYS.map(analyte=>({analyte,unit:HASHIMOTO_TEST_RANGES[analyte].unit,actual:a[analyte],candidate:b[analyte],reference:r?.[analyte]??null,candidate_delta:round(a[analyte]-b[analyte],2),reference_delta:r?round(a[analyte]-r[analyte],2):null}));
 return {available:true,actual_id:actual.id,candidate_id:candidate.id,reference_id:reference?.id||null,distance:round(packageDistance(actual,candidate),6),rows};
}

export function rankHashimotoPackages(actual,candidates=[]){
 if(!actual||!Array.isArray(candidates))return [];
 return candidates.filter(candidate=>candidate?.id!==actual.id).map(candidate=>{try{const distance=packageDistance(actual,candidate);return {id:candidate.id,label:`${candidate.profile?.name||'Fiktives Profil'} · ${candidate.pattern?.label||'Szenario'}`,distance:round(distance,6),similarity:round(1/(1+distance),6),scenario:candidate};}catch{return null;}}).filter(Boolean).sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id));
}

export function createHashimotoWorkup(actual,candidates=[],selectedId=''){
 if(!actual)return {synthetic:true,clinical_ready:false,status:'not_evaluable',ranking:[],selected:null,closest:null,comparison:null,limitations:['Kein Ist-Szenario ausgewählt.']};
 const ranking=rankHashimotoPackages(actual,candidates),selected=candidates.find(candidate=>candidate.id===selectedId)||null,closest=ranking[0]?.scenario||null,chosen=selected||closest;
 return {synthetic:true,clinical_ready:false,forecast:null,workup_version:'hashimoto-package-workup-v1',actual_id:actual.id,selected:selected?selected.id:null,closest:closest?closest.id:null,ranking:ranking.map(({scenario,...item})=>item),comparison:chosen?compareHashimotoPackages(actual,chosen,closest):null,summary:chosen?`Das ausgewählte Gesamtpaket liegt mathematisch ${round(chosen===closest?ranking[0].distance:packageDistance(actual,chosen),4)} normierte Einheiten vom Ist-Paket entfernt.`:'Kein Vergleichspaket vorhanden.',limitations:['Die Auswahl ist eine normalisierte Zahlenähnlichkeit über das gesamte synthetische Wertepaket.','Ähnlichkeit ist keine medizinische Eignung, Ursache, Diagnose oder Therapieempfehlung.','Testgrenzen sind keine konkreten Laborreferenzbereiche.']};
}
