import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,today,pick,evolve,hint,forms} from './game.js'

test('Thirty days of three choices, including swaps, save and restore',()=>{
 const p=plan()
 for(let i=0;i<30;i++){
  const first=today(p).choices
  assert.equal(new Set(first.map(x=>x.a)).size,3)
  p.swapped=i%2===1
  const second=today(p).choices
  if(p.swapped)assert.equal(new Set([...first,...second].map(x=>x.a)).size,5)
  assert(pick(p,second[0].a))
  assert.deepEqual(p,JSON.parse(JSON.stringify(p)))
 }
 assert.equal(p.stats.reduce((a,b)=>a+b),30)
 assert(!pick(p,1))
})
test('Every form is reachable with a valid calendar',()=>{
 let seed=713
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const ids=new Set()
 function prove(stats){
  const p=plan(random)
  for(const d of p.deck){
    const a=d.slice(0,3).sort((a,b)=>(stats[b]-p.stats[b])-(stats[a]-p.stats[a]))[0]
    pick(p,a)
  }
  ids.add(evolve(p.stats,p.log))
 }
 for(let i=0;i<5;i++){
  prove([0,0,0,0,0].map((_,a)=>a===i?18:3))
  for(let j=0;j<5;j++)if(i!==j)for(const weights of [[14,7,3],[12,12,2],[14,10,2]])prove([0,0,0,0,0].map((_,a)=>a===i?weights[0]:a===j?weights[1]:weights[2]))
 }
 for(const s of [[6,6,6,6,6],[7,6,6,6,5],[8,7,6,5,4],[8,8,6,5,3],[8,8,8,3,3]])prove(s)
 assert.equal(forms.length,50)
 for(const f of forms){
  assert(hint(f).length>0)
  if(ids.has(f.id))continue
  const target=[6,6,6,6,6]
  if(f.b===9)target.splice(0,5,...[[6,6,6,6,6],[8,8,6,5,3],[7,6,6,6,5],[8,8,8,3,3],[8,7,6,5,4]][f.a])
  else if(f.a===f.b){target.fill(3);target[f.a]=18}
  else{
    const b=f.b<5?f.b:f.b-5+Number(f.b-5>=f.a)
    target.fill(f.b<5?3:2);target[f.a]=14;target[b]=f.b<5?7:10
  }
  for(let i=0;i<100&&!ids.has(f.id);i++)prove(target)
  assert(ids.has(f.id),f.name)
 }
})
