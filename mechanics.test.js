import test from 'node:test'
import assert from 'node:assert/strict'
import {Dash,CHARGE,MAX_GAP} from './runner.js'
import {bindControls} from './inputs.js'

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

function inputFixture(){
 const scene=Object.assign(new EventTarget(),{clientWidth:393,clientHeight:852})
 const pause=new EventTarget(),events=new EventTarget()
 pause.getBoundingClientRect=()=>({left:280,right:380,top:10,bottom:54})
 const game=new Dash(),actions=[]
 let stops=0
 const reset=bindControls({
  scene,pause,events,running:()=>!stops,
  move:dir=>{actions.push(dir);game.act(dir)},stop:()=>{stops++}
 })
 const send=(el,type,x=0,y=0,props={})=>{
  const e=Object.assign(new Event(type,{cancelable:true}),{
   pointerId:12,isPrimary:true,pointerType:'touch',button:0,
   clientX:x,clientY:y,...props
  })
  el.dispatchEvent(e)
 }
 return {scene,pause,events,send,game,actions,reset,stops:()=>stops}
}

test('A downward swipe slides once, even with focus loss or a compatibility click',()=>{
 const {scene,pause,events,send,game,actions,stops}=inputFixture()
 send(scene,'pointerdown',150,260)
 send(events,'pointermove',150,296)
 send(events,'blur')
 send(events,'pointermove',150,357)
 send(events,'pointerup',151,427)
 send(pause,'click',151,427,{detail:1})
 assert.deepEqual(actions,['down'])
 assert.ok(game.sliding)
 assert.equal(stops(),0)
})
test('A swipe ending on the pause button only triggers its original movement',()=>{
 for(const [x,y,action] of [[320,1,'down'],[310,207,'up'],[115,31,'right'],[390,31,'left']]){
  const {scene,pause,events,send,actions,stops}=inputFixture()
  send(scene,'pointerdown',x,y)
  send(events,'pointerup',310,31)
  send(pause,'click',310,31,{detail:1})
  assert.deepEqual(actions,[action])
  assert.equal(stops(),0)
 }
})
test('A clean pause tap triggers once with no slide',()=>{
 const {pause,events,send,game,actions,stops}=inputFixture()
 send(pause,'pointerdown',324,36)
 send(events,'pointermove',324,38)
 assert.equal(stops(),0)
 send(events,'pointerup',326,39)
 send(pause,'click',326,39,{detail:1})
 assert.equal(stops(),1)
 assert.deepEqual(actions,[])
 assert.equal(game.sliding,false)
})
test('Dragging from the button, cancellation, leaving it, and resetting cannot pause',()=>{
 for(const kind of ['drag','cancel','outside','reset','lost']){
  const {pause,events,send,actions,stops,reset}=inputFixture()
  send(pause,'pointerdown',321,51)
  if(kind==='drag')send(events,'pointermove',321,135)
  if(kind==='cancel')send(events,'pointercancel')
  if(kind==='reset')reset()
  if(kind==='lost')send(pause,'lostpointercapture')
  send(events,'pointerup',321,kind==='outside'?58:51)
  send(pause,'click',321,51,{detail:1})
  assert.equal(stops(),0,kind)
  assert.deepEqual(actions,[])
 }
})
test('A second finger cannot turn a swipe into a pause',()=>{
 const {scene,pause,events,send,actions,stops}=inputFixture()
 const other={pointerId:15,isPrimary:false}
 send(scene,'pointerdown',115,242)
 send(pause,'pointerdown',315,31,other)
 send(events,'pointerup',315,31,other)
 send(pause,'click',315,31,{...other,detail:1})
 send(events,'pointerup',115,385)
 assert.deepEqual(actions,['down'])
 assert.equal(stops(),0)
})
test('Keyboard activation of the pause button still works',()=>{
 const {pause,send,actions,stops}=inputFixture()
 send(pause,'click',0,0,{pointerType:'',detail:0})
 assert.equal(stops(),1)
 assert.deepEqual(actions,[])
})
