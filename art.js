import {clamp,MAX_GAP,JUMP,SLIDE} from './runner.js'
import {camera,city,quad,line,circle,box,ramp,halo} from './city.js'
const tau=Math.PI*2,ink='#06132a',white='#fff8df',lime='#d3ff2d',gold='#ffcc27'
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function rounded(c,x,y,w,h,r,color,stroke,lw=1){
 c.beginPath()
 if(c.roundRect)c.roundRect(x,y,w,h,r)
 else c.rect(x,y,w,h)
 if(color){c.fillStyle=color;c.fill()}if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill()
}
function trefoil(c,x,y,s,color){
 c.save();c.translate(x,y);c.scale(s,s)
 circle(c,0,0,.153,color)
 for(let i=0;i<3;i++){
  c.beginPath();c.arc(0,0,.85,-Math.PI/3,0);c.arc(0,0,.263,0,-Math.PI/3,true);c.closePath();c.fillStyle=color;c.fill()
  c.rotate(tau/3)
 }
 c.restore()
}
function arrow(c,x,y,s,dir,color){
 c.save();c.translate(x,y);c.rotate(dir);c.scale(s,s)
 quad(c,[0,-1,.96,-.15,.55,.23,0,-.29,-.55,.23,-.96,-.15],color,ink,.064)
 quad(c,[-.28,-.11,0,-.33,.28,-.11,.28,.7,-.28,.7],color)
 c.restore()
}
function bolt(c,x,y,r,color,edge){
 c.save();c.translate(x,y);c.scale(r,r)
 quad(c,[.01,-.84,.58,-.84,.13,-.08,.58,-.08,-.31,.87,-.13,.2,-.56,.2],color,edge,.08)
 c.restore()
}
// The ten hand-drawn frames are anchored to the hips, independently of the variable bag silhouette.
function runnerFrames(sheet){
 const atlas=surface(sheet.width,sheet.height),ctx=atlas.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(sheet,0,0)
 const pix=ctx.getImageData(0,0,sheet.width,sheet.height)
 for(let i=3;i<pix.data.length;i+=4)pix.data[i]=clamp((pix.data[i]-72)*1.65,0,255)
 ctx.putImageData(pix,0,0)
 const cells=[
  [29,7,308,430,208],[378,7,315,430,554],[730,7,316,430,900],[1081,7,325,430,1248],[1431,7,316,430,1596],
  [34,449,307,428,199],[372,449,312,428,533],[707,449,306,429,877],[1033,449,369,328,1235],[1402,593,360,288,1589]
 ]
 return cells.map(([x,y,w,h,cx])=>{
  const img=surface(w,h)
  img.getContext('2d').drawImage(atlas,x,y,w,h,0,0,w,h)
  return {img,cx:cx-x,w,h}
 })
}
function tokenArt(shield){
 const img=surface(176,176),c=img.getContext('2d')
 c.translate(88,88)
 if(shield){
  halo(c,0,0,88,'5,254,255',.92)
  quad(c,[0,-60,48,-42,41,11,30,34,0,58,-30,34,-41,11,-48,-42],ramp(c,-36,-50,28,50,'#ddfffc','#00efff','#0084dc'),ink,7)
  quad(c,[0,-42,32,-30,27,9,19,23,0,38,-19,23,-27,9,-32,-30],'#1453a3','#d9ffff',4)
  quad(c,[-19,-5,-4,8,18,-19,26,-10,-3,22,-25,3],white)
 }else{
  halo(c,0,0,85,'255,182,21',.68)
  circle(c,0,5,51,'#b2581b','#341c20',7)
  circle(c,0,0,50,ramp(c,0,-45,0,45,'#fffc9a','#fff45d','#ffad14'),'#fffdbe',3.8)
  circle(c,0,0,39,ramp(c,-28,-22,20,32,'#e56d05','#ffb410','#ff9406'),'#bf5b09',4)
  bolt(c,0,0,39,'#fff8ab','#d66700')
  line(c,-37,-29,-22,-42,'#fffce0',5)
 }
 return img
}
function vanArt(){
 const img=surface(270,350),c=img.getContext('2d')
 c.translate(135,338)
 const body=ramp(c,-120,0,115,0,'#762635','#dc3435','#ff6546','#cf1d38','#831938')
 for(let s of [-1,1]){
  rounded(c,s*84-23,-74,46,75,10,'#09172e','#000516',7)
  rounded(c,s*119-13,-211,26,46,6,'#253656',ink,6)
 }
 rounded(c,-112,-306,224,264,19,body,ink,9)
 rounded(c,-100,-292,200,153,13,'#091a31','#ff9672',4)
 quad(c,[-88,-277,36,-277,-36,-155,-88,-155],'#23577b')
 quad(c,[49,-277,72,-277,3,-155,-19,-155],'#32779b')
 box(c,-98,-221,197,9,'#12243b')
 box(c,-9,-295,18,166,'#ad2f39',ink,4)
 rounded(c,-67,-329,134,25,8,'#fc2f3b',ink,7)
 box(c,-53,-324,104,6,'#ffe870')
 rounded(c,-56,-239,112,103,10,'#d82232','#fff0bd',6)
 for(const d of [-1,1])line(c,d*29,-216,-d*29,-158,'#fff8cb',17)
 for(let j=-3;j<4;j++)quad(c,[j*28-12,-122,j*28+5,-122,j*28+19,-101,j*28+2,-101],'#ffde7e')
 rounded(c,-120,-62,240,29,8,'#24314a',ink,7)
 box(c,-104,-55,208,6,'#738a99')
 for(let s of [-1,1]){
  rounded(c,s*89-17,-98,34,28,5,'#211425',ink,4)
  box(c,s*89-12,-93,24,17,'#ff2a35')
  box(c,s*89-9,-91,18,10,'#ffef90')
  halo(c,s*89,-85,35,'255,27,41',.7)
 }
 rounded(c,-33,-87,66,29,3,'#ffd66b',ink,4)
 line(c,-19,-72,19,-72,'#2d2330',6)
 return img
}
function barArt(high,wide){
 const W=wide?840:275,H=high?393:179
 const img=surface(W,H),c=img.getContext('2d')
 const paint=high?'#30ecff':'#ffb217',edge=high?'#caffff':'#fff189',shade=high?'#0069b7':'#bd4908'
 c.translate(W/2,H-4)
 for(let s of [-1,1]){
  const x=s*(W/2-26)
  box(c,x-11,-H+38,22,H-40,paint,ink,5)
  box(c,x,-H+38,9,H-40,shade)
  box(c,x-20,-18,40,16,'#435572',ink,4)
 }
 const y=-H+42,h=high?128:95
 rounded(c,-W/2+7,y,W-14,h,5,shade,ink,9)
 box(c,-W/2+10,y+3,W-20,h-16,paint)
 c.save()
 box(c,-W/2+14,y+10,W-28,h-29,ink)
 c.beginPath();c.rect(-W/2+14,y+10,W-28,h-29);c.clip()
 for(let i=-W/2-32;i<W/2+88;i+=64)quad(c,[i,y,i+33,y,i-23,y+h,i-56,y+h],paint)
 c.restore()
 box(c,-W/2+12,y,W-24,6,edge)
 for(let x of [-W/2+28,W/2-28]){
  rounded(c,x-16,y-29,32,28,7,'#ff5649',ink,5);box(c,x-11,y-25,22,13,'#ffd661')
 }
 for(let lane=wide?-1:0;lane<=(wide?1:0);lane++){
  const x=lane*282,Y=y+h*.5-6
  rounded(c,x-55,Y-55,110,110,14,ink,paint,8)
  arrow(c,x,Y+(high?-4:6),48,high?Math.PI:0,edge)
 }
 return img
}
export function createArt(textures){
 const a={...textures,frames:runnerFrames(textures.run),token:tokenArt(false),shield:tokenArt(true),van:vanArt()}
 for(let key of ['jump','slide','hurdle','beam'])a[key]=barArt(key==='slide'||key==='beam',key==='slide'||key==='jump')
 return a
}
function obstacle(c,p,row,assets,t){
 if(row.broken)return
 const {x,y,s}=p
 for(const {lane,type,wide} of row.parts){
  const img=assets[type],cx=x+s*lane,w=s*(wide?3.09:.96),h=img.height/img.width*w
  oval(c,cx,y,w*.56,.088*s,'#03081a99')
  if(type==='van'){
   halo(c,cx,y,s*.72,'231,48,21',.24)
   halo(c,cx,y-h*.92,s*.28,'255,54,21',.42+.21*Math.sin(t*9+lane))
  }
  c.drawImage(img,cx-w/2,y-h,w,h)
 }
}
function pickup(c,p,o,art,g){
 const large=o.kind==='shield',x=p.x+p.s*o.lane,y=p.y-(.334+o.height+.04*Math.sin(g.t*4+.43*o.z))*p.s
 const d=(large?.88:.605)*p.s
 oval(c,x,p.y,d*.29,d*.058,'#050620a8')
 const flip=large?1:.64+.36*Math.sin(g.t*4.4+.1*o.z)
 c.drawImage(large?art.shield:art.token,x-d*flip/2,y-d/2,d*flip,d)
}
function crossroads(c,cam,g){
 const turn=g.corners[0]
 if(!turn||turn.done||turn.z-g.m>58)return
 const p=cam.at(turn.z),q=Math.min(cam.size*.59,p.s),x=p.x,y=p.y
 const a=turn.armed?lime:'#ffc827'
 box(c,x-q*2.5,y-q*1.95,q*5,q*1.95,'#122945',ink,.06*q)
 for(let i=-3;i<=3;i++){
  arrow(c,x+q*i*.65,y-q*.84,q*.36,turn.dir*Math.PI/2,a)
 }
 box(c,x-q*2.5,y-q*1.92,q*5,q*.085,a)
 box(c,x-q*2.5,y-q*.14,q*5,q*.1,a)
}
function drawHero(c,cam,art,g){
 const {s,x:x0,y}=cam.at(g.m),x=x0+g.x*s,sy=g.height*s*1.02
 const sl=g.sliding,turn=g.tilt
 const cycle=g.stride%1
 const index=sl?9:g.jump>0?8:Math.floor(cycle*8)
 const frame=art.frames[index]
 const bob=(sl||g.jump>0)?0:(Math.cos(cycle*tau*2)*.026+.03)*s
 const scale=1.475*s/426
 const Y=y-sy-bob+3*scale
 const opacity=g.safe>0&&g.stumble>0?.62+.28*Math.cos(g.t*24):1
 oval(c,x,y,s*.5*(1-g.height*.35),s*.113,'#05081799')
 oval(c,x,y,s*.35*(1-g.height*.54),s*.067,'#040b1da5')
 if(g.shield||g.rush>0){
  const r=s*(sl?.71:.94)
  const color=g.rush>0?'#ffdc4d':'#4ce8ff'
  circle(c,x,Y-(sl?.41:.73)*s,r,color+'20',color+'bb',2.35)
  c.beginPath();c.arc(x,Y-(sl?.41:.73)*s,r-.047*s,3.3,4.32);c.strokeStyle='#effdffb8';c.lineWidth=3;c.stroke()
 }
 c.save();c.translate(x,Y);c.rotate(turn*.17+Math.sin(g.t*33)*g.stumble*.1)
 c.globalAlpha=opacity
 const ratio=sl?.795:1
 if(g.rush>0){
  for(let j=1;j<5;j++){
   c.globalAlpha=.19-.032*j
   c.drawImage(frame.img,-frame.cx*scale,(-frame.h*ratio+j*23)*scale,frame.w*scale,frame.h*scale*ratio)
  }
  c.globalAlpha=1
 }
 c.drawImage(frame.img,-frame.cx*scale,-frame.h*scale*ratio,frame.w*scale,frame.h*scale*ratio)
 c.restore()
 if(g.jump<=0){
  for(let i=0;i<(sl?20:10);i++){
   const k=(g.t*3.5+i*.19)%1,dir=i%2?1:-1
   const u=x+s*dir*(.11+.29*k+.048*Math.sin(82*i)),v=y+(.27*k-.035)*s
   line(c,u,v,u+dir*k*.1*s,v+k*.12*s,sl?'#ffdc6798':'#a7ecff7a',(1-k)*s*.026)
  }
 }
}
function radiation(c,cam,g,death){
 const {w,h}=cam
 const risk=1-g.gap/MAX_GAP
 const phase=g.t*2.3+death*2
 const top=h*(1.014-risk*risk*.113-death*1.22)
 if(top>h*1.024)return
 const primary=ramp(c,0,top-h*.075,0,top+h*.16,'#cbff1300','#bafa3436','#b2ff0ac1','#466600f5')
 box(c,0,top-h*.07,w,1.5*h,primary)
 for(let k=0;k<2;k++){
  const level=top+k*.036*h
  c.beginPath();c.moveTo(0,h+10)
  for(let i=0;i<=46;i++){
   const a=i/46
   const y=level+Math.sin(a*17+phase+k)*h*.013+Math.cos(a*32-phase*1.9)*h*.012
    -Math.pow(Math.abs(a-.5)*2,4)*h*(.06+risk*.12)-h*Math.sin(i*36+phase)*.013
   c.lineTo(a*w,y)
  }
  c.lineTo(w,h+10);c.closePath()
  c.fillStyle=k?'#628c00cb':'#bbfc13ac';c.fill()
  c.strokeStyle=k?'#d9ff5c':'#e5ff8b';c.lineWidth=2;c.stroke()
 }
 for(let i=0;i<29;i++){
  const l=(phase*.63+i*.217)%1,u=w*((.055+i*.34343)%1)
  const v=top-h*(.09+.09*risk)*l-(Math.abs(u/w-.5)**2)*.38*h
  circle(c,u,v,(1-l)*(2+i%4),'rgba(211,255,44,.77)')
 }
 if(death>.64)trefoil(c,w*.5,h*.46,Math.min(w,h)*.28,'#3044209d')
}
export function render(c,w,h,g,art,effects=[],death=0){
 const cam=camera(w,h,g)
 c.save()
 const rattle=g.stumble*4
 c.translate(w/2,h/2);c.rotate(-cam.turn*.067-g.tilt*.014)
 const k=1+Math.abs(cam.turn)*.13+Math.abs(g.tilt)*.035+rattle*.007
 c.scale(k,k);c.translate(-w/2+rattle*Math.cos(g.t*71),-h/2+rattle*Math.sin(g.t*52))
 const sky=c.createLinearGradient(0,0,0,h)
 sky.addColorStop(0,'#050b24');sky.addColorStop(1,'#172436');c.fillStyle=sky;c.fillRect(0,0,w,h)
 city(c,cam,g,art)
 crossroads(c,cam,g)
 const back=[],objects=g.rows.concat(g.items).sort((a,b)=>b.z-a.z)
 for(const obj of objects){
  const depth=obj.z-g.m
  if(depth< -3.7||depth>73)continue
  if(depth<0&&obj.parts){back.push(obj);continue}
  if(depth< -.65)continue
  const p=cam.at(obj.z)
  c.globalAlpha=clamp((73-depth)/34)
  if(obj.parts)obstacle(c,p,obj,art,g.t)
  else pickup(c,p,obj,art,g)
 }
 c.globalAlpha=1
 for(const row of back){
  if(row.kind!=='slide'&&row.kind!=='beam')obstacle(c,cam.at(row.z),row,art,g.t)
 }
 drawHero(c,cam,art,g)
 for(const row of back){
  if(row.kind==='slide'||row.kind==='beam'){
   c.globalAlpha=clamp(1+(row.z-g.m)*.4)
   obstacle(c,cam.at(row.z),row,art,g.t)
  }
 }
 c.globalAlpha=1
 for(const fx of effects){
  const t=(g.t-fx.t)/fx.life
  if(t<0||t>=1)continue
  const p=cam.at(g.m),x=p.x+p.s*(fx.x+fx.dx*t),y=p.y-p.s*(fx.y+fx.dy*t-1.32*t*t)
  c.globalAlpha=1-t
  line(c,x,y,x+.055*p.s*fx.dx,y-.055*p.s*(fx.dy-t*1.8),fx.color,Math.max(1.5,p.s*.038*(1-t)))
 }
 c.restore()
 if(g.rush>0||cam.turn){
  c.save()
  for(let j=0;j<42;j++){
   const d=(g.t*2.8+j*.87)%1,angle=j*2.4
   const x=Math.cos(angle)*w*.72,y=Math.sin(angle)*h*.83
   line(c,w*.5+x*(.43+.4*d),h*.39+y*(.43+.4*d),w*.5+x*(.47+.64*d),h*.39+y*(.47+.64*d),j%2?'#ffec648f':'#bffcff83',1.5+j%4)
  }
  c.restore()
 }
 const wash=ramp(c,0,0,0,h,'#03061e8f','#040d2200','#040d2200','#040d2200','#010b259e')
 box(c,0,0,w,h,wash)
 if(g.stumble>.33)box(c,0,0,w,h,'rgba(255,58,0,'+((g.stumble-.33)*.47)+')')
 radiation(c,cam,g,death)
}
