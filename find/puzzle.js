import {worlds} from './worlds.js'

export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const penalty={miss:3000,hint:10000}
export const maxZoom=6
export const freshCamera=()=>({x:0,y:0,z:1})
export const toScreen=(cam,x,y)=>[cam.x+x*cam.z/1000,cam.y+y*cam.z/1000]
export const fromScreen=(cam,x,y)=>[1000*(x-cam.x)/cam.z,1000*(y-cam.y)/cam.z]
export function cameraAt(zoom,[wx,wy],[sx,sy]=[.5,.5]){
  const z=clamp(zoom,1,maxZoom)
  return {z,x:clamp(sx-wx*z/1000,1-z,0),y:clamp(sy-wy*z/1000,1-z,0)}
}

// All daily puzzles change at midnight in Japan.
export const dayKey=(ms=Date.now())=>new Date(ms+9*3600000).toISOString().slice(0,10).replaceAll('-','')
export const pad=n=>String(n).padStart(2,'0')
export function format(ms){
  const tenths=Math.floor(ms/100)
  return pad(Math.floor(tenths/600))+':'+pad(Math.floor(tenths/10)%60)+'.'+tenths%10
}

// Deterministic 32-bit generator, so a shared run keeps its exact hiding places.
function random(seed){
  let x=seed>>>0
  return ()=>{
    x=(x+0x6D2B79F5)>>>0
    let t=Math.imul(x^(x>>>15),1|x)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}
function shuffle(input,rnd){
  const a=[...input]
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(rnd()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export const sprite=id=>({tile:id===3?1:id,flip:id===3})
export function board(seed,stage){
  const map=worlds[stage]
  const pose=shuffle([0,1,2,3,4,5],random(seed))[stage]
  const rnd=random(seed^Math.imul(stage+1,0x93a2c49b))
  const positions=[]
  for(const p of shuffle(map.points,rnd)){
    if(positions.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>=map.size*1.23)) positions.push(p)
    if(positions.length===map.count) break
  }
  // Lookalikes miss at least one of the three clues, even at the summer festival.
  const near=shuffle([24,25,26,27,31],rnd)
  const similar=shuffle([6,8,9,11,13,15,23,28,29,30,32,33,34,35],rnd)
  const other=shuffle([7,10,12,14,16,17,18,19,20,21,22],rnd)
  const ids=[pose,...Array.from({length:map.doubles},(_,i)=>near[i%near.length])]
  for(let i=0;ids.length<positions.length;i++) ids.push((i%3===2?other:similar).pop())
  const people=positions.map(([x,y],i)=>({x,y,id:ids[i]}))
  const target=people[0]
  const angle=rnd()*Math.PI*2
  const hint=[target.x+Math.cos(angle)*55,target.y+Math.sin(angle)*55]
  return {map,people:people.sort((a,b)=>a.y-b.y),target,hint}
}

// At low zoom the effective touch area stays large. Never steal a tap on a nearer face.
export function hit(puzzle,cam,side,u,v){
  const [x,y]=fromScreen(cam,u,v)
  const {target:t,map:{size},people}=puzzle
  const dx=Math.abs(x-t.x),dy=Math.abs(y-t.y)
  const unit=1000/(side*cam.z)
  if(dx>Math.max(.41*size+unit*3,17*unit)||dy>Math.max(.51*size+unit*3,18*unit))return false
  return people.every(p=>p===t||Math.hypot(dx,dy)<=Math.hypot(x-p.x,y-p.y))
}
