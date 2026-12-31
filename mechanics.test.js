import test from 'node:test'
import assert from 'node:assert/strict'
import {Dash,CHARGE,MAX_GAP} from './runner.js'

function reach(game,z){
 while(game.m<z&&!game.ended)game.update(.01)
 assert.ok(!game.ended,'caught at '+game.m)
}

test('No input: the wave catches up, fires end once and freezes the score',()=>{
 const all=[]
 const g=new Dash(31,event=>all.push(event))
 g.update(12)
 assert.equal(g.hits,2)
 assert.equal(g.ended,true)
 assert.equal(g.gap,0)
 const final=g.m
 assert.equal(Math.floor(final),64)
 assert.equal(g.act('up'),false)
 g.update(5)
 assert.equal(g.m,final)
 assert.equal(all.filter(n=>n==='end').length,1)
})

test('The first highlighted jump, slide and lane cues give time to react',()=>{
 for(const delay of [0,.12,.24,.35,.45,.55]){
  const g=new Dash(71)
  for(const move of ['up','down','right']){
   while(!g.ended&&g.m<95&&!(g.prompt?.ready&&!g.prompt.ok))g.update(1/30)
   assert.equal(g.prompt?.move,move)
   g.update(delay)
   assert.ok(g.act(move))
  }
  reach(g,95)
  assert.equal(g.hits,0)
  assert.equal(g.lane,1)
  assert.ok(g.rush>0)
 }
})
test('Opening sequence accepts slightly early gestures',()=>{
 const g=new Dash()
 reach(g,25);g.act('up');reach(g,54);g.act('down');reach(g,71)
 assert.equal(g.dodges,2)
 assert.equal(g.hits,0)
})
test('Coin pickup, dash, recovery and a single-use shield',()=>{
 const g=new Dash()
 g.items=[];g.rows=[]
 g.gap=8
 for(let j=0;j<CHARGE;j++)g.pickup({kind:'coin'})
 assert.equal(g.rush,4.5)
 assert.equal(g.charge,0)
 assert.ok(g.gap>17&&g.gap<=MAX_GAP)
 g.pickup({kind:'coin'})
 assert.equal(g.charge,0)
 g.hit('車両')
 g.update(4.6);g.hit('車両')
 assert.equal(g.hits,0)
 g.update(1.2)
 g.pickup({kind:'shield'});g.hit('車両')
 assert.equal(g.shield,false)
 assert.equal(g.hits,0)
 g.update(1.2);g.hit('車両')
 assert.equal(g.hits,1)
 assert.ok(g.gap>0&&g.gap<7)
})
test('Corner direction works at the lane edge, wrong turn costs distance',()=>{
 for(const correct of [false,true]){
  const g=new Dash(441)
  g.m=180;g.rows=[];g.items=[];g.next=999
  g.corners=[{z:210,dir:-1,armed:false,done:false}]
  g.act('left')
  reach(g,195)
  assert.equal(g.prompt.move,'left')
  g.act(correct?'left':'right')
  reach(g,212)
  assert.equal(g.hits,correct?0:1)
  assert.equal(g.turns,correct?1:0)
  assert.equal(g.zone,1)
 }
})
test('Lane changes clamp to the road and a slide cancels a jump',()=>{
 const g=new Dash()
 g.act('left');g.act('left');g.update(.2);assert.equal(g.x,-1)
 g.act('right');g.update(.06);g.act('right');g.update(.21)
 assert.equal(g.x,1)
 g.act('up');g.update(.19);g.act('down')
 assert.equal(g.height,0);assert.ok(g.sliding)
})
test('A route remains playable at high speed across seeds and frame rates',()=>{
 const routes=new Set()
 for(let seed=1;seed<=36;seed++)for(const fps of [20,30,60]){
  const g=new Dash(seed*125637),seen=new Set()
  const dt=1/fps
  const track=[]
  // Remove power-ups to check every obstacle without relying on immunity.
  g.pickup=o=>{o.taken=true;g.gap=MAX_GAP}
  while(g.m<2800&&!g.ended){
   const row=g.rows.find(r=>!r.taken)
   if(g.corner&&!g.corner.armed)g.act(g.corner.dir>0?'right':'left')
   if(row&&!g.corner){
    const seconds=(row.z-g.m)/g.speed
    if(seconds<1.06&&g.target!==row.path)g.act(row.path>g.target?'right':'left')
    if(seconds<.44&&!seen.has(row)){
     track.push(row.kind+row.path)
     seen.add(row)
     if(['jump','hurdle'].includes(row.kind))g.act('up')
     if(['slide','beam'].includes(row.kind))g.act('down')
    }
   }
   g.update(dt)
   assert.equal(g.hits,0,'seed '+seed+' at '+g.m+' '+g.lastHit)
  }
  routes.add(track.slice(0,70).join('/'))
  assert.ok(g.m>=2800&&g.turns>=9&&g.dodges>70)
  assert.ok(g.rows.length<10&&g.items.length<62)
 }
 assert.equal(routes.size,36)
})
