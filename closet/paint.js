import {swatches} from './game.js'

// The sheets use shared neck, waist, ankle and grip coordinates.
const gear=[[208,162],[208,160],[208,119],[208,144],[208,148],[208,101],[208,179],[208,160],[177,208],[208,178],[208,166],[208,206],[157,208],[208,193],[189,208],[184,208]]
const hats=[[0,-25,103,76],[0,-34,104,85],[0,-40,154,85],[0,-24,119,81],[0,-50,135,94],[7,10,110,51],[0,-24,140,105],[0,-56,123,90]]
const bagSize=[85,100,110,99,68,99,80,90]
const upperMask=[
 'M-42 80H-26L-21 105Q0 138 21 105L26 80H42V62H140V334H-140V62H-42Z',
 'M-31 88L-22 97Q0 145 22 97L31 88H140V334H-140V88Z',
 'M-42 73L-24 83L-20 106L0 121L22 106L26 80L42 73H140V334H-140V73Z',
 'M-33 90L-17 96L0 111L18 96L33 90H140V334H-140V90Z',
 'M-29 81L-21 99Q0 137 22 98L29 81H140V334H-140V81Z',
 'M-29 80L-22 100Q0 130 22 100L29 80H140V334H-140V80Z',
 'M-29 83L-21 102L0 120L22 101L29 83H140V334H-140V83Z',
 'M-28 81L-21 97L0 132L22 97L28 81H140V334H-140V81Z'
]
const handClip=[
 'M-130 271L-77 281L0 339L76 281L130 271V340H-130Z',
 'M-130 278L-76 282L0 339L72 282L130 278V340H-130Z',
 'M-130 278L-76 282L0 339L72 282L130 278V340H-130Z',
 'M-130 276L-76 283L0 339L76 283L130 276V340H-130Z',
 'M-135 170L-64 213L-71 305L0 321L75 305L63 212L135 172V340H-135Z',
 'M-130 275L-76 280L0 339L72 280L130 275V340H-130Z',
 'M-135 172L-60 207L-74 301L0 332L74 302L63 207L135 172V340H-135Z',
 'M-135 210L-64 260L-72 320H72L68 260L135 210V340H-135Z'
]
export const canvas=(w,h=w)=>{
 const s=document.createElement('canvas')
 s.width=w;s.height=h
 return s
}
function tint(image,slot,id,color){
 if(!color||slot===5)return image
 const c=image.getContext('2d'),W=image.width,H=image.height,frame=c.getImageData(0,0,W,H),p=frame.data
 const rgb=swatches[color].slice(1).match(/../g).map(x=>parseInt(x,16))
 // Preserve outlines, skin, pale highlights, and the mascot print.
 for(let j=0;j<p.length;j+=4){
  if(!p[j+3])continue
  const y=Math.floor(j/4/W),x=Math.abs((j/4)%W-W/2)
  const skin=p[j]>135&&p[j]>p[j+1]+19&&p[j+1]>p[j+2]+20&&p[j+1]>106
  if(slot===0){
   const neck=[117,117,118,105,116,116,118,124][id]
   if(y<80||(x<22&&y<neck-.025*x*x)||(x<40&&y<97&&skin))continue
   if(x>76&&y>=278||x>74&&y>=270&&skin)continue
   if([4,6,7].includes(id)&&x>62&&y>(id===7?250:id===4?214:206)-.50*(x-65))continue
  }
  if(slot===0&&id===5&&y>138&&y<224&&x<38&&p[j+1]>208&&p[j+2]>189)continue
  if(slot===1&&((id===4&&y>=109)||(id===6&&y>=109)||(id===7&&y>=161)))continue
  if(slot===2&&(id===7||id===4)&&skin)continue
  if(slot===4&&id===5&&y<115&&x<54&&p[j+1]>192)continue
  const high=Math.max(p[j],p[j+1],p[j+2]),low=Math.min(p[j],p[j+1],p[j+2])
  if(high<36||low>239)continue
  let a=Math.min(1,(high-36)/50,(239-low)/24)
  if((slot===2||slot===3||slot===4)&&high-low<28&&high>170)a*=.16
  const lum=(p[j]*.24+p[j+1]*.56+p[j+2]*.2)/255
  for(let i=0;i<3;i++){
   const v=lum<.51?rgb[i]*Math.pow(lum/.51,.68):rgb[i]+(248-rgb[i])*(lum-.51)/.49
   p[j+i]=p[j+i]*(1-a)+v*a
  }
 }
 c.putImageData(frame,0,0)
 return image
}
export function paintKit(art){
 const cache=new Map()
 const sprite=(k,i,dye=0)=>{
  if(i<0)return null
  const key=k+'-'+i+'-'+dye
  if(cache.has(key))return cache.get(key)
  let img=art.wardrobe,x=i*256,y=0,w=256,h=320
  if(k===1){y=323;h=218}
  if(k===2){img=art.shoes;x=i*194;w=194;h=96}
  if(k>=3){
   img=art.accessories
   const a=(k-3)*8+i
   x=2+(a%4)*212;y=2+Math.floor(a/4)*212;[w,h]=gear[a]
  }
  const s=canvas(w,h)
  s.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h)
  tint(s,k,i,dye)
  if(cache.size>64)cache.delete(cache.keys().next().value)
  cache.set(key,s);return s
 }
 function avatar(look){
  const img=canvas(800,1200),c=img.getContext('2d')
  c.imageSmoothingQuality='high'
  c.scale(2,2);c.translate(200,60)
  const [top,lower,feet,hat,bag]=look
  const get=k=>sprite(k,look[k],look[k+6])
  const body=get(0),pants=get(1),shoes=get(2)
  // Connect every collar of a shoe to the same ankle position.
  const short=[4,6,7].includes(lower)
  c.fillStyle=lower===6?'#faf6ee':short||feet===7||feet===4?'#ffbf8b':'#272333'
  c.lineWidth=2;c.strokeStyle='#211728'
  for(const x of [-44,44]){
   c.fillRect(x-12,474,24,25);c.strokeRect(x-12,474,24,25)
  }
  const y=feet===7?477:449
  const drawShoes=()=>c.drawImage(shoes,0,y-449,194,543-y,-97,y,194,543-y)
  if(!short)drawShoes()
  c.drawImage(pants,-128,269,256,short?226:230)
  if(short)drawShoes()
  if(bag>=0){
   const b=get(4),w=bagSize[bag],h=b.height*w/b.width
   c.drawImage(b,104-w/2,294,w,h)
  }
  c.drawImage(body,-128,0)
  // A slightly larger head keeps the smile legible on narrow phone screens.
  c.save()
  c.translate(0,98);c.scale(1.22,1.22);c.translate(0,-98)
  c.clip(new Path2D('M-50 0H50V81L22 82Q0 119 -22 82L-50 81Z'))
  c.drawImage(sprite(0,0),-128,0)
  c.restore()
  if(hat>=0){
   const [x,y,w,h]=hats[hat]
   c.drawImage(get(3),x-w/2,y,w,h)
  }
  return img
 }
 function background(c,w,h,id){
  if(id<6){
   const x=id%3*512+1,y=Math.floor(id/3)*512+1
   // Bias crops toward the floor to keep feet grounded in wide layouts.
   const ratio=w/h,pw=ratio>1?510:510*ratio,ph=ratio>1?510/ratio:510
   c.drawImage(art.scenes,x+(510-pw)*.5,y+(510-ph)*.78,pw,ph,0,0,w,h)
  }else{
   const dark=id===7,g=c.createLinearGradient(0,0,w*.35,h)
   g.addColorStop(0,dark?'#4435aa':'#ff9fba');g.addColorStop(.7,dark?'#a185f4':'#ffe4b8');g.addColorStop(1,dark?'#8ab2fa':'#ffafae')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.save();c.translate(w/2,h/2);c.scale(h/520,h/520)
   for(let j=-5;j<=5;j++)for(let i=-10;i<=10;i++){
    const x=(i+(j%2)*.5)*68,y=j*60
    if(dark)spark(c,x,y,(i+j)%2===0?10:6,'#ffffff70')
    else{c.fillStyle='#ffffff52';c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill()}
   }
   c.fillStyle=dark?'#e7daff50':'#fff6ec85';c.beginPath();c.ellipse(0,186,196,43,0,0,Math.PI*2);c.fill()
   c.restore()
  }
 }
 function thumbnail(k,i,color=0){
  const p=canvas(k===5?278:256,240),c=p.getContext('2d')
  c.imageSmoothingQuality='high'
  if(k===5){background(c,278,240,i);return p}
  const b=sprite(k,i,color)
  c.save();c.translate(128,120)
  if(k===0){
   const shrink=i===7?.88:.94
   c.scale(shrink,shrink);c.translate(0,i===7?-195:-185)
   c.clip(new Path2D(upperMask[i]))
   c.clip(new Path2D('M-151 -151H151V360H-151Z'+handClip[i]),'evenodd')
   c.drawImage(b,-128,0)
  }else if(k===1){
   const h=[212,212,212,212,106,212,105,160][i],s=h<175?1.13:.96
   c.scale(s,s);c.drawImage(b,0,0,256,h,-128,-h/2,256,h)
  }else if(k===2){
   c.scale(2.1,2.1)
   c.drawImage(b,0,i===7?46:16,97,i===7?41:71,-52,i===7?-18:-34,97,i===7?41:71)
  }else{
   const scale=Math.min(199/b.width,184/b.height)
   c.scale(scale,scale);c.drawImage(b,-b.width/2,-b.height/2)
  }
  c.restore()
  return p
 }
 return {avatar,background,thumbnail}
}
export function spark(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r)
 c.fillStyle=color
 c.beginPath();c.moveTo(0,-1.25)
 c.quadraticCurveTo(.14,-.12,1,0);c.quadraticCurveTo(.14,.12,0,1.25)
 c.quadraticCurveTo(-.14,.12,-1,0);c.quadraticCurveTo(-.14,-.12,0,-1.25)
 c.fill();c.restore()
}
export function drawPerson(c,img,x,foot,H,stroke=true){
 c.save();c.translate(x,foot)
 const s=H/545
 c.scale(s,s)
 c.fillStyle='#41214244';c.beginPath();c.ellipse(0,-4,112,17,0,0,2*Math.PI);c.fill()
 // One shadow beneath the whole cutout, rather than shadows between clothes.
 const off=canvas(800,1200),d=off.getContext('2d')
 d.drawImage(img,0,0);d.globalCompositeOperation='source-in';d.fillStyle='white';d.fillRect(0,0,800,1200)
 if(stroke){
  c.shadowColor='#45244b82';c.shadowBlur=Math.round(s*8);c.shadowOffsetY=Math.round(s*5)
  c.drawImage(off,-200,-593,400,600)
  c.shadowColor='transparent'
  for(let j=0;j<12;j++)c.drawImage(off,-200+3.2*Math.cos(j*Math.PI/6),-593+3.2*Math.sin(j*Math.PI/6),400,600)
 }
 c.drawImage(img,-200,-593,400,600)
 c.restore()
}
