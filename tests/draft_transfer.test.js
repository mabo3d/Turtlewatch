import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareDraftTransfer,draftTransferComparison,createDraftProjections} from '../turtlewatch/static/scenario_sync.js';
const ctx={id:'synthetic-scenario',revision:7};
const catalog=[{id:'p4',ingredient_id:'t4',unit:'µg',split_denominator:2,source:{status:'manufacturer_supported'}},{id:'p3',ingredient_id:'t3',unit:'µg',split_denominator:2,source:{status:'manufacturer_supported'}}];
const request={synthetic:true,ingredient_id:'t4',choices:[{product_id:'p4',denominator:2,whole_stock:7,loose_stock:1}],target:'125.125',period:'day',enforce_stock:true,weights:[1,2,3,4,5,6],max_parts_per_day:5};
const args=(changes={})=>({entry:{context:ctx,projection:{requests:[request]}},context:ctx,latestRevision:7,catalog,dirty:false,busy:false,transitioning:false,locked:false,backup:null,...changes});
test('transfer copies exact decimal, period, parts, stock and optimizer settings independently',()=>{
 const store=createDraftProjections();store.publish('source',ctx,{requests:[request]});const entry=store.read('source',ctx.id);
 const copy=prepareDraftTransfer(args({entry}));assert.deepEqual(copy,{...request,hypothetical:false,allow_zero_days:false});copy.choices[0].denominator=1;copy.weights[0]=0;assert.deepEqual(store.read('source',ctx.id).projection.requests,[request]);
});
test('transfer refuses stale or foreign context, even when both editors appear clean',()=>{
 for(const a of [{latestRevision:8},{context:{id:'other',revision:7}},{context:{id:ctx.id,revision:6}},{entry:null},{entry:{context:{id:ctx.id,revision:8},projection:{requests:[request]}}}])assert.throws(()=>prepareDraftTransfer(args(a)),/Revisionsstand/);
});
test('transfer refuses dirty, busy, transitioning or locally backed-up receiver',()=>{
 for(const a of [{dirty:true},{busy:true},{transitioning:true},{backup:{context:ctx,data:{}}}])assert.throws(()=>prepareDraftTransfer(args(a)),/Entwurf/);
});
test('transfer refuses medication locks, incompatible source scope, unchanged medication and multi-drug drafts',()=>{
 assert.throws(()=>prepareDraftTransfer(args({locked:true})),/gesperrt/);
 for(const [projection,regex] of [[{medication_locked:true},/gesperrt/],[{scope_compatible:false},/Testbereich/],[{medication_changed:false},/keine geänderte/],[{requests:[]},/einzelne/],[{requests:[request,{...request,ingredient_id:'t3'}]},/einzelne/]])assert.throws(()=>prepareDraftTransfer(args({entry:{context:ctx,projection:{requests:[request],...projection}}})),regex);
});
test('transfer rejects hypothetical or zero-day dosing, unconfirmed halves, malformed stock and unsupported settings',()=>{
 const invalid=[{synthetic:false},{target:'0'},{target:'125.1259'},{period:'month'},{hypothetical:true},{allow_zero_days:true},{enforce_stock:'true'},{choices:[]},{choices:[{product_id:'p3',denominator:2}]},{choices:[{product_id:'p4',denominator:4}]},{choices:[{product_id:'p4',denominator:1,loose_stock:1}]},{choices:[{product_id:'p4',denominator:2,whole_stock:-1}]},{choices:[{product_id:'p4',denominator:2,loose_stock:1001}]},{weights:[1]},{weights:[1,2,3,4,5,11]},{max_parts_per_day:0},{unknown:true}];
 for(const change of invalid)assert.throws(()=>prepareDraftTransfer(args({entry:{context:ctx,projection:{requests:[{...request,...change}]}}})),undefined,JSON.stringify(change));
 assert.throws(()=>prepareDraftTransfer(args({catalog:catalog.map(p=>({...p,source:{status:'unverified'}}))})),/Teilbarkeit/);
});
test('field comparison includes amounts, periods, stock, weights and mathematical assumptions without conversion',()=>{
 const source=prepareDraftTransfer(args());assert.deepEqual(draftTransferComparison(source,structuredClone(source)),[]);
 const previous={...source,target:'875.875',period:'week',choices:[{product_id:'p4',denominator:1,whole_stock:4,loose_stock:0}],enforce_stock:false,weights:[1,1,1,1,1,1],max_parts_per_day:4,allow_zero_days:true};
 const changes=draftTransferComparison(source,previous);assert.equal(changes.length,6);assert.match(changes[0],/875\.875 µg\/Woche → 125\.125 µg\/Tag/);assert.match(changes.at(-1),/Nulltage ja →/);assert.equal(draftTransferComparison(source,null).length,7);
});
