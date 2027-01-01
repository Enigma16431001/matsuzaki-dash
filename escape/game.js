export const plan=[
 '#################',
 '#...............#',
 '#.##.###.###.##.#',
 '#.##..##.##..##.#',
 '#.##..##.##..##.#',
 '#...............#',
 '###.####.####.###',
 '#...............#',
 '#.##..##.##..##.#',
 '#.##..##.##..##.#',
 '#.##.###.###.##.#',
 '#...............#',
 '#################'
]
export const H=plan.length,W=plan[0].length
export const point=(x,z)=>({x:x+.5,z:z+.5})
export const entrance=point(1,1)
export const directions=[[1,0],[0,1],[-1,0],[0,-1]]
export const modes=['見学','標準','悪夢']
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const wall=(x,z)=>plan[Math.floor(z)]?.[Math.floor(x)]!=='.'
export const cell=p=>Math.floor(p.z)*W+Math.floor(p.x)
const at=n=>point(n%W,Math.floor(n/W))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const spots=[
 [[4,1],[5,1],[6,1]],
 [[15,5],[12,3],[15,8],[12,9]],
 [[4,9],[3,7],[1,11],[5,11]]
]
export function fresh(level=1,rand=Math.random){
 const keys=spots.map((area,i)=>({...point(...area[Math.floor(rand()*area.length)]),i,got:false,color:['#ffd364','#79e7ff','#ff929f'][i]}))
 return {
 level,p:{...entrance,a:0,pitch:-.045},foe:{...point(13,11),goal:null,steps:0},
 keys,count:0,t:0,started:false,walk:0,moving:false,running:false,breath:1,winded:false,
 chase:0,stun:0,charge:0,flash:0,status:'play',range:99,visible:false,turn:0,noise:0,
 message:'光る鍵に近づくと拾える',ttl:4.2,alerted:false
 }
}
export function ray(a,b){
 const n=Math.ceil(distance(a,b)*18)
 for(let i=1;i<n;i++)if(wall(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
export function route(a,b){
 const start=cell(a),end=cell(b)
 if(start===end)return []
 const q=[start],parent=new Int16Array(W*H).fill(-1)
 parent[start]=start
 for(let i=0;i<q.length;i++){
  const n=q[i]
  if(n===end)break
  for(const next of [n+1,n-1,n+W,n-W]){
   if(parent[next]!==-1||plan[Math.floor(next/W)]?.[next%W]!=='.')continue
   q.push(next);parent[next]=n
  }
 }
 if(parent[end]===-1)return []
 const out=[]
 for(let n=end;n!==start;n=parent[n])out.push(at(n))
 return out.reverse()
}
export function destination(g){
 if(g.count===3)return entrance
 const options=g.keys.filter(k=>!k.got)
 const len=k=>route(g.p,k).length
 return options.sort((a,b)=>len(a)-len(b))[0]
}
export function guide(g){
 const dest=destination(g)
 const path=route(g.p,dest)
 const near=path[0]||dest
 return {angle:wrap(Math.atan2(near.z-g.p.z,near.x-g.p.x)-g.p.a),path,dest,
 meters:Math.max(1,Math.round(3*(path.length?distance(g.p,near)+path.length-1:distance(g.p,dest))))}
}
export function info(g,text,t=2.2){g.message=text;g.ttl=t}
export function fire(g){
 if(g.status!=='play'||g.charge>0||!g.level)return false
 g.flash=.28;g.charge=13
 if(distance(g.p,g.foe)<5.5&&ray(g.p,g.foe)){
   g.stun=4.5;info(g,'閃光で足止めした。今のうちに！')
 }else info(g,'閃光が届かなかった')
 return true
}
function clear(x,z,r){
 return !wall(x-r,z-r)&&!wall(x+r,z-r)&&!wall(x-r,z+r)&&!wall(x+r,z+r)
}
function move(p,x,z,r){
 if(clear(p.x+x,p.z,r))p.x+=x
 if(clear(p.x,p.z+z,r))p.z+=z
}
function chase(g,dt){
 const {foe:f,p,level}=g
 g.range=distance(f,p)
 g.visible=g.range<8.3&&ray(p,f)
 if(!g.started||g.stun>0||g.t<4)return
 if(g.range<.37&&g.visible){g.status='caught';return}
 const alarm=g.visible||g.range<2.8||g.running||g.chase>0||g.count===3
 const speed=(level===2?1.03:.62)+g.count*.058+(alarm?.174:0)
 if(g.visible&&g.range<1.6&&clear((p.x+f.x)/2,(p.z+f.z)/2,.13))f.goal={...p,direct:true}
 else if(!f.goal||f.goal.direct||distance(f,f.goal)<.028){
   const next=route(f,p)[0]
   f.goal=next||{...p,direct:true}
 }
 const d=distance(f,f.goal)
 if(!d)return
 const frac=Math.min(speed*dt/d,1)
 const x=(f.goal.x-f.x)*frac,z=(f.goal.z-f.z)*frac
 const old={...f}
 move(f,x,z,.105)
 if(distance(old,f)<.0001||distance(old,f)<speed*dt*.45&&d>.05){
   f.goal=at(cell(f))
 }
 f.steps+=distance(old,f)
}
export function update(g,input,dt){
 if(g.status!=='play')return
 if(dt>.025){
   const n=Math.ceil(dt/.025)
   for(let i=0;i<n&&g.status==='play';i++)update(g,input,dt/n)
   return
 }
 const {p}=g
 const turn=Math.sign(g.turn)*Math.min(14*dt,Math.abs(g.turn))
 g.turn-=turn;p.a=wrap(p.a+turn+input.turn*dt*2.28)
 const power=Math.hypot(input.x,input.y)
 g.moving=power>.08
 if(g.moving)g.started=true
 if(!g.started)return
 g.t+=dt
 for(const prop of ['flash','charge','stun','ttl','chase'])g[prop]=Math.max(0,g[prop]-dt)
 if(g.breath>.28)g.winded=false
 g.running=g.moving&&input.sprint&&!g.winded
 g.breath=clamp(g.breath+dt*(g.running?-.19:.139),0,1)
 if(!g.breath)g.winded=true
 if(g.moving){
   const rate=(g.running?1.85:1.075)*dt/Math.max(1,power)
   const dx=rate*(Math.cos(p.a)*input.y-Math.sin(p.a)*input.x)
   const dz=rate*(Math.sin(p.a)*input.y+Math.cos(p.a)*input.x)
   const ox=p.x,oz=p.z
   move(p,dx,dz,.155)
   g.walk+=Math.hypot(ox-p.x,oz-p.z)
 }
 for(const key of g.keys){
   if(!key.got&&distance(p,key)<.55){
    key.got=true;g.count++;g.chase=6
    info(g,g.count===3?'鍵がそろった。正面玄関へ戻れ！':'鍵を拾った　'+g.count+' / 3')
   }
 }
 if(g.count===3&&distance(p,entrance)<.64){g.status='escaped';return}
 if(g.level)chase(g,dt)
}
export const readTime=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
