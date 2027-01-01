import test from "node:test"
import * as G from './game.js'
import {quest,entities,path,starts} from './field.js'
import assert from 'node:assert/strict'
const fresh=i=>Object.assign(G.newGame(),{starter:i})
const verify=(s)=>{
 assert(G.valid(JSON.parse(JSON.stringify(s))))
 assert(s.hp>=0&&s.hp<=G.hpMax(s)&&s.mp>=0&&s.mp<=G.mpMax(s))
 const [id,label]=quest(s)
 assert(id==='travel'||entities(s).some(e=>e.id===id),JSON.stringify({s,id,label}))
 for(let e of entities(s)){
  let end=path(s.area,starts[s.area],[e.x,e.y+7]).at(-1)
  assert(Math.hypot(end[0]-e.x,end[1]-e.y-7)<11,e.id+' '+s.area+' '+end)
 }
}
for(let start=0;start<3;start++)for(let reverse=0;reverse<2;reverse++)for(let optional=0;optional<2;optional++)test(`Campaign • starter ${start}, reverse ${reverse}, extras ${optional}`,()=>{
 let s=fresh(start),recoveries=0
 const fight=(id,tier=false)=>{
  assert.equal(G.lock(s,id),'')
  G.encounter(s,id,tier)
  let maxTurns=100
  while(s.b.hp&&--maxTurns){
   let {weak,damage,big}=G.intent(s)
   const unlocked=G.known(s).filter(i=>G.canAct(s,i))
   let move=unlocked.includes(weak)?weak:unlocked[0]??3
   if(s.charge===4)move=5
   if(G.preview(s,move).hit<s.b.hp){
    if(big)move=3
    if(!big&&s.hp<=damage*1.4&&G.canAct(s,4))move=4
   }
   assert(G.canAct(s,move))
   const action=G.cast(s,move);assert(action)
   s=JSON.parse(JSON.stringify(s))
   assert(G.valid(s))
   if(!s.hp){if(++recoveries>4)throw Error('blocked '+id+' '+JSON.stringify(s));G.exitBattle(s);G.encounter(s,id,tier)}
  }
  assert(maxTurns>0)
  const r=G.victory(s)
  assert(r);assert.equal(G.victory(s),null)
 }
 verify(s);fight(0)
 for(let a=1;a<=3;a++){
  s.area=a;verify(s)
  const trio=a===1?[1,2]:a===2?[4,5,6]:[8,9,10]
  if(reverse)trio.reverse()
  if(optional||reverse){G.openChest(s);assert.equal(G.openChest(s),undefined);G.buy(s,1)}
  for(const id of trio.slice(0,optional?3:2)){
   fight(id);verify(s)
  }
  if(a===2){assert(G.lock(s,7));s.puzzle=true}
  if(optional&&a===1){s.friend=true;s.mp+=6}
  assert.equal(quest(s)[0],'m'+(a*4-1))
  fight(a*4-1)
  verify(s)
 }
 assert(G.stars(s)===3)
 s.ending=start?'星送り':'道しるべ'
 verify(s)
 if(optional){s.area=0;G.openChest(s);assert(G.allFound(s));s.area=3;verify(s);fight(11,true);assert.equal(s.rank,1)}
})
test("Downed player can recover without losing progress",()=>{
for(let i=0;i<3;i++){
 let s=fresh(i);G.encounter(s,0);s.hp=1;G.cast(s,3);assert.equal(s.hp,0);assert.equal(G.cast(s,3),null)
 G.exitBattle(s);assert(!s.b);assert.equal(s.hp,G.hpMax(s))
 assert(!G.drink(s));assert(!G.buy(s,2));assert.equal(s.gold,10)
}
})
