import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commitLanguage,commitDisplayLanguage,currentLanguage,descriptionKeys,explanation,renderLanguage,translateDisplayText,moduleNote,severityLabel,interactionLabel} from '../turtlewatch/static/language.js';
import {renderScreening,renderCalendar} from '../turtlewatch/static/planning_calendar.js';

// A settings preview is not a committed global setting.
test('language preview and invalid settings do not mutate the active level',()=>{
 commitLanguage(2);
 try{
  const preview=explanation('settings',3);
  assert.match(preview,/Fachlich/);assert.equal(currentLanguage(),2);
  for(const invalid of [0,4,'1',true,null])assert.throws(()=>commitLanguage(invalid));
  assert.equal(currentLanguage(),2);
  assert.equal(commitLanguage(1),true);assert.equal(commitLanguage(1),false);
  assert.equal(explanation('health'),explanation('health',1));
 }finally{commitLanguage(2);}
});
test('all 17 static module bindings and both dynamic evidence descriptions cover three levels',()=>{
 const html=readFileSync(new URL('../turtlewatch/static/index.html',import.meta.url),'utf8');
 const staticKeys=[...html.matchAll(/data-tw-explanation="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(staticKeys).size,17);assert.equal(descriptionKeys.length,19);
 assert.deepEqual(new Set([...staticKeys,'knowledge_numeric','knowledge_qualitative']),new Set(descriptionKeys));
 for(const key of descriptionKeys){
  const lines=[1,2,3].map(l=>explanation(key,l));
  assert.equal(new Set(lines).size,3,key);
  if(!['settings','overview','controls'].includes(key))for(const line of lines)assert.match(line,/keine medizinische Freigabe/);
 }
 assert.equal(explanation('__proto__'),'Erläuterung nicht hinterlegt.');
});
test('language rendering updates explanation nodes without modifying input values or source evidence',()=>{
 const fields=descriptionKeys.map(k=>({dataset:{twExplanation:k},textContent:'',value:'130.125',source:'TEST-Original'}));
 const root={querySelectorAll:s=>{assert.equal(s,'[data-tw-explanation]');return fields;}};
 const source={textContent:'Originalquelle, 120 min',href:'https://example.test/TEST'};
 renderLanguage(root,1);const before=fields.map(x=>x.textContent);
 renderLanguage(root,3);assert.ok(fields.every((x,i)=>x.textContent!==before[i]&&x.value==='130.125'&&x.source==='TEST-Original'));
 assert.deepEqual(source,{textContent:'Originalquelle, 120 min',href:'https://example.test/TEST'});
});
test('display language translates UI phrases without changing original mode',()=>{
 commitDisplayLanguage('en');
 try{
  assert.equal(translateDisplayText('Einstellungen'),'Settings');
  assert.equal(translateDisplayText('Künstlichen Laborwert speichern'),'Save synthetic laboratory value');
  assert.equal(translateDisplayText('Version 0.10.0-dev.55'),'Version 0.10.0-dev.55');
  assert.equal(translateDisplayText('TEST-Originalbefund'),'TEST-Originalbefund');
  commitDisplayLanguage('original');
  assert.equal(translateDisplayText('Einstellungen'),'Einstellungen');
 }finally{commitDisplayLanguage('de');}
});
test('central module and conflict vocabulary retains uncertainty and missing statuses',()=>{
 for(const level of [1,2,3]){
  assert.match(moduleNote('Blutwertprognose',level),/keine|ohne/);
  assert.match(moduleNote('Datensicherung',level),/offen/);
  assert.equal(moduleNote('Lexikon',level),'Offen – nicht implementiert');
  assert.equal(severityLabel('__proto__',level),'Nicht klassifiziert');
  assert.equal(interactionLabel('unbekannt',level),'Interaktionstyp nicht klassifiziert');
  assert.match(interactionLabel('clinical_effect',level),/Ursache offen|Mechanismus offen|ohne gesicherten Mechanismus/);
 }
});
test('offline local modules are not falsely labelled as unimplemented',()=>{
 for(const name of ['Lokaler Simulator','Privater Gerätespeicher','Tageschecks und Beobachtungszone','Verschlüsselter Export/Import']){
  assert.doesNotMatch(moduleNote(name,2),/Offen|Open/);
 }
 assert.match(moduleNote('Lexikon',2),/Offen/);
});
class Node{
 constructor(tag,ns=''){this.tag=tag;this.namespaceURI=ns;this.children=[];this.textContent='';this.attrs={};}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(k,v){this.attrs[k]=v;}
}
const textTree=n=>[n.textContent,...n.children.flatMap(textTree)].join('\n');
test('screening renders source, exact minutes and original event indices in all three levels',()=>{
 const old=globalThis.document;globalThis.document={createElement:t=>new Node(t),createElementNS:(ns,t)=>new Node(t,ns)};
 try{
  const root=new Node('div');const result={rule_version:'TEST-5',events:[{index:1,at:'08:00',kind:'coffee'},{index:0,at:'09:00',product_id:'p4'}],conflicts:[{severity:'evidence',interaction_type:'pharmacokinetic',message:'TEST Originalbefund',events:[0,1],actual_minutes:0,minimum_minutes:120,source:'https://example.test/TEST',source_revision:3,fact_id:'TEST-F',fact_revision:2,conditions:'TEST Gültigkeitsbereich'}]};const snapshot=structuredClone(result);
  for(const level of [1,2,3]){renderScreening(root,result,level);const txt=textTree(root);for(const token of ['TEST-5','TEST Originalbefund','Ist-Abstand 0 min','Prüfgrenze 120 min','09:00 · p4 / 08:00 · coffee','https://example.test/TEST','Quellenrevision 3','Faktrevision 2','TEST Gültigkeitsbereich','Keine medizinische Freigabe'])assert.ok(txt.includes(token),token);}
  assert.deepEqual(result,snapshot);
  renderScreening(root,{conflicts:[]},1);assert.match(textTree(root),/keine Aussage zur medizinischen Sicherheit/);
  renderScreening(root,{},1);assert.match(textTree(root),/nicht dokumentiert/);
  renderScreening(root,null,1);assert.equal(root.children.length,0);
 }finally{globalThis.document=old;}
});
test('calendar distinguishes missing screening from completed screening without green clearance marks',()=>{
 const old=globalThis.document;globalThis.document={createElement:t=>new Node(t),createElementNS:(ns,t)=>new Node(t,ns)};
 try{
  const root=new Node('div'),events=[{at:'2026-12-14T08:00:00+01:00',kind:'coffee'}];
  const marks=n=>[...(n.tag==='circle'?[n.attrs.fill]:[]),...n.children.flatMap(marks)];
  renderCalendar(root,events);assert.match(textTree(root),/Keine aktuelle Konfliktprüfung/);assert.deepEqual(marks(root),['#718096']);
  renderCalendar(root,events,[]);assert.match(textTree(root),/keine Aussage zur medizinischen Sicherheit/);assert.deepEqual(marks(root),['#718096']);
  renderCalendar(root,events,[{events:[0]}]);assert.match(textTree(root),/coffee !/);assert.deepEqual(marks(root),['#c2410c']);
 }finally{globalThis.document=old;}
});
