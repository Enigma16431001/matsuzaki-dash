import {courses} from './courses.js'
// Distances are game metres. Time and collision checks are independent of the display refresh rate.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const ease=t=>t*t*(3-2*t)
export const JUMP=.88,SLIDE=.82,MAX_GAP=30,CHARGE=18
export const zones=courses.map(c=>c.name)
const specials=['shield','magnet','clock','heart','pulse']
const movement=['left','right','up','down']
function randomSource(seed){
 let s=seed>>>0
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
export class Dash{
 constructor(seed=1,event=()=>{},guided=true,stage=-1){
  this.rand=randomSource(seed)
  this.event=event;this.guided=guided
  this.course=courses[stage]||null;this.stage=this.course?stage:-1
  this.magnet=0;this.slow=0;this.pulse=0;this.cleared=false
  this.m=0;this.t=0;this.speed=11;this.lane=0;this.x=0;this.target=0;this.from=0;this.move=1
  this.jump=0;this.slide=0;this.rush=0;this.safe=0;this.gap=24;this.stumble=0
  this.queued=null
  this.coins=0;this.charge=0;this.shield=false;this.hits=0;this.dodges=0;this.turns=0
  this.ended=false;this.lastHit='';this.sparks=0
  this.items=[];this.rows=[];this.corners=[]
  this.stride=0;this.tilt=0;this.passed=0
  this.lastPath=0;this.count=0;this.next=0;this.nextItem=98;this.itemIndex=0
  this.zone=0;this.corner=null;this.spin=0;this.spinDir=1;this.sectionStart=0;this.nextTurn=210
  if(this.course){
   this.zone=stage;this.speed=this.course.pace
   this.line(6,0,3,3)
   this.course.rows.forEach(([z,kind,path],i)=>{
    if(kind==='turn'){
     this.corners.push({z,dir:path,armed:false,done:false})
     this.line(z-17,path,5,3.5);this.lastPath=path
    }else this.row(z,kind,path,stage===0&&i<3)
   })
   for(const [z,kind,lane] of this.course.items)this.special(z,kind,lane)
   this.line(this.course.length-10,this.lastPath,3,3)
   return
  }
  this.line(6,0,7,2.92)
  this.row(36,'jump',0,true)
  this.row(65,'slide',0,true)
  this.row(94,'block',1,true)
  this.next=120;this.lastPath=1
  this.populate()
 }
 get height(){
  const t=1-this.jump/JUMP
  return this.jump>0?4*t*(1-t):0
 }
 get sliding(){return this.slide>0}
 get prompt(){
  if(this.ended)return null
  const c=this.corner
  if(c&&!c.done)return {move:c.dir>0?'right':'left',kind:'turn',distance:c.z-this.m,ok:c.armed}
  const row=this.rows.find(r=>!r.taken&&r.z>this.m&&r.guide)
  if(row&&row.z-this.m<this.speed*2.05){
   const move=row.kind==='jump'?'up':row.kind==='slide'?'down':row.path<0?'left':'right'
   const seconds=(row.z-this.m)/this.speed
   const ready=row.kind==='block'||seconds<=.74
   const ok=this.queued?.move===move||(move==='up'?this.jump>seconds:move==='down'?this.slide>seconds:this.target===row.path)
   return {move,kind:row.kind,distance:row.z-this.m,ok,ready}
  }
  return null
 }
 line(z,lane,n,step,arch=0){
  for(let i=0;i<n;i++)this.items.push({z:z+i*step,lane,kind:'coin',height:arch*Math.sin(Math.PI*i/(n-1)),taken:false})
 }
 special(z,kind,lane){
  this.items.push({z,kind,lane,height:.13,taken:false})
 }
 row(z,kind,path,guide=false){
  const lanes=[-1,0,1],parts=[]
  const all=kind==='jump'||kind==='slide'
  if(all)parts.push({type:kind,lane:0,wide:true})
  else if(kind==='block'||kind==='single'){
   for(const lane of lanes)if(lane!==path&&(kind==='block'||lane===this.lastPath))parts.push({type:'van',lane})
  }else{
   for(const lane of lanes)parts.push({type:lane===path?kind:lane===this.lastPath&&this.rand()<.4?(kind==='hurdle'?'beam':'hurdle'):'van',lane})
  }
  this.rows.push({z,kind,path,parts,guide:guide&&this.guided,taken:false})
  const high=kind==='jump'||kind==='hurdle'
  if(this.course)this.line(z-4.5,path,high?4:3,high?3:4.5,high?.88:0)
  else if(high)this.line(z-5,path,5,2.5,.88)
  else this.line(z-5.7,path,4,2.85)
  this.lastPath=path
 }
 populate(){
  while(this.next<=this.m+112){
   const z=this.next
   // Keep the 32 m corner input window clear of obstacles even at maximum speed.
   if(z>=this.nextTurn-41){
    const turn=this.nextTurn
    const dir=this.rand()<.5?-1:1
    this.corners.push({z:turn,dir,armed:false,done:false})
    this.line(turn-17,dir,5,3.5)
    this.next=turn+33+this.rand()*4
    this.nextTurn=turn+245+Math.floor(this.rand()*66)
    this.lastPath=dir;continue
   }
   const level=clamp((z-110)/1100)
   const lanes=[-1,0,1].filter(n=>n!==this.lastPath&&Math.abs(this.lastPath-n)<=1)
   const path=lanes[Math.floor(this.rand()*lanes.length)]
   let kind='block'
   const pick=this.rand()
   if(this.count===0)kind='single'
   else if(pick<.21)kind='jump'
   else if(pick<.41)kind='slide'
   else if(pick<.58&&z>270)kind=this.rand()<.5?'hurdle':'beam'
   else if(pick>.83)kind='single'
   if(z>=this.nextItem){
    this.special(z-10,specials[this.itemIndex++%specials.length],path)
    this.nextItem=z+65+this.rand()*35
   }
   this.row(z,kind,path);this.count++
   const atSpeed=11+9*(1-Math.exp(-z/620))
   this.next+=atSpeed*(1.77-.54*level+this.rand()*.34)
  }
 }
 act(move){
  if(this.ended||!movement.includes(move))return false
  if(move==='up'||move==='down'){
   // In the opening tutorial accept slightly early swipes and time them to clear the obstacle.
   this.queued=null
   const cue=this.prompt
   if(cue&&cue.move===move&&!cue.ready&&cue.distance/this.speed<=1.12){
    this.queued={move,z:this.m+cue.distance}
    return true
   }
  }
  if(move==='left'||move==='right'){
   const dir=move==='right'?1:-1
   if(this.corner&&!this.corner.armed&&this.corner.dir===dir){
    this.corner.armed=true;this.event('turnOK',this.corner)
   }
   const next=clamp(this.target+dir,-1,1)
   if(next===this.target)return true
   this.from=this.x;this.target=next;this.move=0
   this.event('lane')
  }else if(move==='up'){
   if(this.jump>.12)return false
   this.jump=JUMP;this.slide=0;this.event('jump')
  }else{
   if(this.slide>.09)return false
   this.jump=0;this.slide=SLIDE;this.event('slide')
  }
  return true
 }
 hit(reason){
  if(this.rush>0||this.safe>0)return
  if(this.shield){
   this.shield=false;this.safe=1.1;this.event('guard');return
  }
  this.hits++;this.lastHit=reason
  this.stumble=.67;this.safe=1.3;this.gap=Math.max(0,this.gap-14)
  this.event('hit',reason)
  if(this.gap<=0)this.finish(reason)
 }
 finish(reason){
  if(this.ended)return
  this.ended=true;this.lastHit=reason;this.gap=0
  this.event('end',reason)
 }
 pickup(o){
  if(this.ended||o.taken)return
  o.taken=true
  if(o.kind!=='coin'){
   if(o.kind==='shield')this.shield=true
   if(o.kind==='magnet')this.magnet=6
   if(o.kind==='heart')this.gap=Math.min(MAX_GAP,this.gap+10)
   if(o.kind==='clock')this.slow=4
   if(o.kind==='pulse'){
    this.pulse=.65
    for(const r of this.rows){
     if(r.taken||r.z<this.m||r.z>this.m+50)continue
     r.broken=true;r.taken=true
    }
   }
   this.event(o.kind,o);return
  }
  this.coins++;this.gap=Math.min(MAX_GAP,this.gap+.28)
  this.event('coin',o)
  if(this.rush<=0){
   this.charge++
   if(this.charge>=CHARGE){
    this.charge=0;this.rush=4.5
    this.gap=Math.min(MAX_GAP,this.gap+5)
    this.event('boost')
   }
  }
 }
 check(row){
  row.taken=true
  if(this.rush>0){this.event('smash',row);row.broken=true;return}
  const part=row.parts.find(o=>o.wide||Math.abs(this.x-o.lane)<.52)
  if(!part){this.dodges++;return}
  const {type}=part
  if((type==='jump'||type==='hurdle')&&this.height>.35){this.dodges++;this.event('clear');return}
  if((type==='slide'||type==='beam')&&this.sliding){this.dodges++;this.event('clear');return}
  row.broken=true
  this.hit(type==='van'?'車両':type==='jump'||type==='hurdle'?'バリケード':'低いゲート')
 }
 step(dt){
  if(this.ended)return
  this.t+=dt
  const oldJump=this.jump,oldRush=this.rush
  for(const k of ['jump','slide','safe','stumble','rush','spin','magnet','slow','pulse'])this[k]=Math.max(0,this[k]-dt)
  if(oldJump&&this.jump===0)this.event('land')
  if(oldRush&&!this.rush){this.safe=Math.max(this.safe,1.18);this.event('boostEnd')}
  this.move=Math.min(1,this.move+dt/.165)
  this.x=this.move===1?this.target:this.from+(this.target-this.from)*ease(this.move)
  this.tilt+=(clamp((this.target-this.x)*1.22,-1,1)-this.tilt)*Math.min(1,dt*14)
  this.lane=Math.round(this.x)
  const pace=this.course?this.course.pace+1.3*this.m/this.course.length:11+9*(1-Math.exp(-this.m/620))
  this.speed=pace*(this.rush>0?1.32:this.stumble>0?.64:1)*(this.slow>0?.65:1)
  this.m+=dt*this.speed;this.stride+=dt*(1.7+.073*this.speed)
  if(this.course&&this.m>=this.course.length){
   this.m=this.course.length;this.ended=true;this.cleared=true
   this.event('goal',this.stage);return
  }
  if(this.queued&&this.queued.z-this.m<=.52*this.speed)this.act(this.queued.move)
  this.gap=Math.max(0,this.gap-dt*(this.m<150?0:.22+.16*clamp(this.m/1300)))
  if(this.gap<=0){this.finish('放射線');return}
  for(const item of this.items){
   if(item.taken||Math.abs(item.z-this.m)>.78)continue
   if((Math.abs(item.lane-this.x)<.58&&Math.abs(item.height-this.height)<.76)||this.rush>0||(this.magnet>0&&item.kind==='coin'))this.pickup(item)
  }
  for(const row of this.rows){
   if(!row.taken&&row.z-this.m<.18){
    this.check(row);if(this.ended)return
   }
  }
  this.corner=this.corners.find(c=>!c.done&&(c.z-this.m)<Math.min(32,2.05*this.speed))||null
  if(this.corner&&this.rush>0)this.corner.armed=true
  if(this.corner&&this.corner.z<=this.m){
   const c=this.corner;c.done=true
   if(c.armed||this.rush>0){this.turns++;this.event('turn',c)}
   else this.hit('曲がり角')
   this.spin=.64;this.spinDir=c.dir
   if(!this.course)this.zone=(this.zone+1)%zones.length
   this.sectionStart=c.z
   this.corner=null
  }
  if(this.m>=this.passed+100){
   this.passed+=100;this.event('milestone',this.passed)
  }
  if(Math.floor(this.m*.5)!==this.tidy){
   this.tidy=Math.floor(this.m*.5)
   this.items=this.items.filter(it=>it.z>=this.m-5&&!it.taken)
   this.rows=this.rows.filter(r=>r.z>this.m-6)
   this.corners=this.corners.filter(c=>c.z>this.m-8)
   if(!this.course)this.populate()
  }
 }
 update(dt){
  while(dt>1e-7&&!this.ended){
   const slice=Math.min(dt,1/100)
   this.step(slice);dt-=slice
  }
 }
}
