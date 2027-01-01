import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,plan,point,wall,route,guide,cell,update,distance,fire,entrance,ray} from './game.js'

const wait={x:0,y:0,turn:0,sprint:false}
const walk={...wait,y:1}
const run={...walk,sprint:true}

function layouts(level){
 const rounds=[]
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
  const samples=[(i+.5)/3,(j+.5)/4,(k+.5)/4]
  rounds.push(fresh(level,()=>samples.shift()))
 }
 return rounds
}

test('Every key layout has a walkable route, from spawn to all keys and back',()=>{
 const cases=layouts(0)
 assert.equal(new Set(cases.map(g=>g.keys.map(cell).join())).size,48)
 for(const g of cases){
  assert(!g.keys.some(k=>wall(k.x,k.z)))
  assert.equal(guide(g).angle,0)
  for(let tick=0;tick<1000&&g.status==='play';tick++){
   g.p.a+=guide(g).angle
   update(g,walk,.08)
   assert(!wall(g.p.x,g.p.z))
  }
  assert.equal(g.status,'escaped')
  assert.equal(g.count,3)
  assert(distance(g.p,entrance)<.64)
  assert.equal(g.foe.steps,0)
 }
})

test('Standard mode can be completed using the arrow, sprint and flash',()=>{
 for(const g of layouts(1)){
  for(let i=0;i<1600&&g.status==='play';i++){
   g.p.a+=guide(g).angle
   if(g.range<1.45&&g.visible&&!g.charge)fire(g)
   update(g,run,.045)
   assert(!wall(g.foe.x,g.foe.z))
  }
  assert.equal(g.status,'escaped',g.keys.map(cell).join())
 }
})
test('The clock waits for input, running consumes energy, walls block movement',()=>{
 const g=fresh(0)
 update(g,wait,8)
 assert.equal(g.t,0)
 update(g,{...run,y:-1},6)
 assert(g.winded)
 assert(g.p.x>1&&g.p.x<1.5)
 assert.equal(g.count,0)
 update(g,wait,3)
 assert(!g.winded)
 assert(!fire(g))
 assert.equal(g.status,'play')
})
test('The pursuer can reach every corridor without passing through walls',()=>{
 for(let z=0;z<plan.length;z++)for(let x=0;x<plan[z].length;x++){
  if(wall(x,z))continue
  const g=fresh(1)
  Object.assign(g.p,point(x,z))
  g.started=true
  const len=route(g.foe,g.p).length
  for(let i=0;i<100+len*20&&g.status==='play';i++){
   const prev={...g.foe}
   update(g,wait,.1)
   assert(!wall(g.foe.x,g.foe.z)&&ray(prev,g.foe))
  }
  assert.equal(g.status,'caught',x+','+z)
  const t=g.t
  update(g,run,.1)
  assert.equal(t,g.t)
 }
})
test('Flash respects walls, distance, stun and cooldown',()=>{
 const g=fresh(2)
 g.started=true; g.t=5
 Object.assign(g.foe,point(4,3))
 assert(fire(g))
 assert.equal(g.stun,0)
 Object.assign(g.foe,point(2,1))
 assert(!fire(g))
 g.charge=0
 assert(fire(g))
 const foe={...g.foe}
 update(g,wait,4)
 assert.equal(distance(foe,g.foe),0)
 assert(g.stun>0)
 update(g,wait,2)
 assert.equal(g.status,'caught')
})
