import test from 'node:test'
import assert from 'node:assert/strict'
import {serving,addServing,mergeFoods} from '../src/favorites.js'
import {sum} from '../src/nutrition.js'
const food={id:'one',name:'Porridge',qty:250,kcal:375,p:20,c:45,f:'',basis:'portion',unit:'g',meal:0}
test('Portion und Eintrag bleiben unabhängig',()=>{
 const a=addServing(food,'2026-12-25',1),b=addServing(food,'2026-12-26')
 assert.notEqual(a.id,b.id);assert.notEqual(a.id,food.id)
 assert.equal(a.meal,1);assert.equal(b.meal,0);assert.equal(a.date,'2026-12-25')
 assert.equal(a.f,'');assert.equal(sum([a,b]).kcal,750)
 a.qty=125;assert.equal(sum([a]).p,10);assert.equal(food.qty,250)
})
test('100 ml, Übernahme von Gastdaten und ältere Konten',()=>{
 const drink={...food,basis:'100',unit:'ml',qty:200,kcal:45}
 assert.equal(sum([serving(drink)]).kcal,90)
 assert.deepEqual(mergeFoods(undefined,[food]),[food])
 assert.deepEqual(mergeFoods([food],[food]),[food])
})
