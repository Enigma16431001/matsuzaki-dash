import {test} from 'node:test'
import assert from 'node:assert/strict'
import {wardrobe,colors,themes,initial,equip,history,validLook,judge,score,record,loadState,randomStyle} from './game.js'

test('Every clothing slot and background can be selected independently',()=>{
 assert.equal(wardrobe.length,6)
 for(const [slot,part] of wardrobe.entries()){
  assert.equal(new Set(part.items).size,8)
  for(const id of part.items.keys()){
   const start=initial.slice()
   if(slot===3||slot===4)start[slot]=-1
   const look=equip(start,slot,id)
   assert.ok(validLook(look))
   assert.equal(look[slot],id)
   for(const i of start.keys())if(i!==slot)assert.equal(look[i],start[i])
  }
 }
})
test('Hats and bags can be removed, and selecting a different item resets its own color',()=>{
 let look=initial.slice();look[6]=3;look[10]=4
 look=equip(look,4,0)
 assert.equal(look[4],-1);assert.equal(look[10],0);assert.equal(look[6],3)
 look=equip(look,3,7)
 assert.equal(look[3],7);assert.equal(equip(look,3,7)[3],-1)
 assert.equal(equip(look,0,0)[0],0)
 assert.equal(equip(look,0,2)[6],0)
})
test('Undo, redo and alternate histories retain complete outfits',()=>{
 const h=history(initial)
 assert.equal(h.back,false);assert.equal(h.forward,false)
 const first=equip(initial,0,3),second=equip(first,1,3)
 h.push(first);h.push(second)
 assert.deepEqual(h.move(-1),first)
 assert.deepEqual(h.move(-1),initial)
 assert.deepEqual(h.move(1),first)
 assert.equal(h.push(first),false)
 h.push(equip(first,2,3));assert.equal(h.forward,false)
 assert.equal(h.push([]),false)
 for(let i=0;i<91;i++)h.push(equip(first,2,i%8))
 assert.ok(validLook(h.look));assert.ok(h.back)
})
test('All eight challenges have a three-star outfit in every color, and no solution is mandatory in free play',()=>{
 const solutions=[[0,0,0,-1,0],[1,1,1,6,6],[4,4,4,2,3],[7,7,7,5,4],[2,5,0,1,0],[6,6,6,0,2],[5,5,5,3,5],[3,3,3,7,1]]
 assert.equal(themes.length,solutions.length)
 let progress=themes.map(()=>0)
 for(const [id,outfit] of solutions.entries()){
  for(const color of colors.keys()){
   const look=[...outfit,themes[id].scene,...Array(5).fill(color)]
   assert.ok(validLook(look))
   assert.deepEqual(judge(id,look),[true,true,true])
   progress=record(progress,id,look)
  }
  const miss=solutions.map(o=>score(id,[...o,0,0,0,0,0,0])).indexOf(0)
  assert.ok(miss>=0)
  assert.equal(record(progress,id,solutions[miss])[id],3)
 }
 assert.equal(progress.reduce((a,b)=>a+b,0),24)
 assert.equal(score(-1,initial),0)
})
test('Randomizer produces a fresh outfit and retains scenery',()=>{
 let look=equip(initial,5,7)
 for(let n=0;n<1200;n++){
  const next=randomStyle(look);assert.ok(validLook(next));assert.equal(next[5],7)
  assert.notDeepEqual(look,next);look=next
 }
})
test('Album, challenge progress and outfit survive reloading; invalid storage cannot break startup',()=>{
 const look=[5,3,0,3,5,6,3,0,5,1,0]
 const pic={look,time:5000,theme:6}
 const raw={look,theme:6,album:[pic],records:[3,0,1,0,0,0,3,0],muted:true}
 assert.deepEqual(loadState(JSON.stringify(raw)),raw)
 const bad=loadState('{"look": [],"theme":"map","album":[null,{}],"records":[4,-1]}')
 assert.deepEqual(bad.look,initial);assert.deepEqual(bad.album,[])
 assert.equal(bad.theme,-1);assert.deepEqual(bad.records,themes.map(()=>0))
 assert.deepEqual(loadState('invalid'),loadState())
})
