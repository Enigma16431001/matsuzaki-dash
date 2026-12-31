// Projection of the road, shopfronts and street furniture into the chase camera.
import {clamp,ease} from './runner.js?v=3'
const tau=Math.PI*2,ink='#07132a'
export function quad(c,points,color,edge,lw=1){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath()
 if(color){c.fillStyle=color;c.fill()}
 if(edge){c.lineWidth=lw;c.strokeStyle=edge;c.stroke()}
}
export function line(c,x,y,u,v,color,lw=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=lw;c.stroke()
}
export function circle(c,x,y,r,fill,edge,lw=1){
 c.beginPath();c.arc(x,y,r,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}
}
export function box(c,x,y,w,h,color,stroke,lw=1){
 if(color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.strokeRect(x,y,w,h)}
}
export function ramp(c,x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
export function halo(c,x,y,r,rgb,amount=1){
 if(r<.01)return
 const a=c.createRadialGradient(x,y,0,x,y,r)
 a.addColorStop(0,'rgba('+rgb+','+amount+')');a.addColorStop(1,'rgba('+rgb+',0)')
 box(c,x-r,y-r,r*2,r*2,a)
}
function hash(i){
 let n=(Math.imul(i,1597334677)+531)>>>0
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
const path=z=>Math.sin(z*.021)*1.8+.75*Math.sin(z*.047+1)
export function camera(w,h,g){
 const center=w/2, y=h*.291, ground=h*(w<h?.811:.824),size=Math.min(.287*w,.176*h)
 const depth=8.4-(g.rush>0?.58:0)
 const turn=g.spin>0?Math.sin(g.spin/.64*Math.PI)*g.spinDir:0
 const heading=(path(g.m+1)-path(g.m)),starting=path(g.m)
 function at(z){
  const d=z-g.m,ratio=depth/Math.max(.32,d+depth)
  const lateral=(path(z)-starting-heading*d*.93)*.84
  const bend=clamp(lateral*ratio,-.43,.43)+turn*clamp(d/22)*.5
  return {x:center+size*(bend-g.x*.19),y:y+(ground-y)*ratio,s:size*ratio,d,ratio}
 }
 return {w,h,center,y,ground,size,at,turn,heading}
}
function span(c,a,b,l,r,paint,height=0){
 quad(c,[a.x+a.s*l,a.y-height*a.s,b.x+b.s*l,b.y-height*b.s,b.x+b.s*r,b.y-height*b.s,a.x+a.s*r,a.y-height*a.s],paint)
}
function wall(c,a,b,l,lo,hi,paint){
 quad(c,[a.x+a.s*l,a.y-lo*a.s,b.x+b.s*l,b.y-lo*b.s,b.x+b.s*l,b.y-hi*b.s,a.x+a.s*l,a.y-hi*a.s],paint)
}
function shops(c,cam,tex,side,a,b,n){
 const l=2.29*side,x=a.x+a.s*l,X=b.x+b.s*l
 if((x<0&&X<0)||(x>cam.w&&X>cam.w)||Math.abs(x-X)<.5)return
 const index=(n+131+(side<0?1:0))%4
 const high=4.46,H=high+1.4+hash(n+side)*2.6
 wall(c,a,b,l,high-.08,H,'#0b1d39')
 wall(c,a,b,l,H-.14,H,'#263e65')
 const color=['#0f627f','#8d6273','#354c82','#06668f'][index]
 for(let j=high+.26;j<H-.54;j+=.84){
  wall(c,a,b,l,j,j+.48,color)
  wall(c,a,b,l,j+.2,j+.25,'#0e274c')
 }
 for(let k=0;k<6;k++){
  const mix=k/6
  line(c,x+(X-x)*mix,a.y+(b.y-a.y)*mix-H*(a.s+(b.s-a.s)*mix),x+(X-x)*mix,a.y+(b.y-a.y)*mix-high*(a.s+(b.s-a.s)*mix),ink,2)
 }
 // Short vertical strips give the hand-painted façades a perspective-correct falloff.
 const count=clamp(Math.ceil(Math.abs(X-x)/(cam.compact?4:1.6)),1,cam.compact?128:440)
 const tile=tex.width/4
 for(let i=0;i<count;i++){
  const t=i/count,u=(i+1)/count,r=(t+u)*.5
  const sx=1-t*a.s/(b.s+(a.s-b.s)*t),ex=1-u*a.s/(b.s+(a.s-b.s)*u)
  const px=x+(X-x)*t,px2=x+(X-x)*u
  const py=a.y+(b.y-a.y)*r,sy=a.s+(b.s-a.s)*r
  if((px>cam.w&&px2>cam.w)||(px<0&&px2<0))continue
  c.drawImage(tex,tile*(index+(side===1?ex:1-sx)),0,Math.max(.5,tile*(sx-ex)),tex.height,Math.min(px,px2)-.42,py-sy*high,Math.abs(px-px2)+.85,sy*high+.5)
 }
 wall(c,a,b,l,.02,high,'#030c2552')
 if(a.d>22)wall(c,a,b,l,.02,H,'rgba(19,46,93,'+clamp((a.d-22)*.01,0,.86)+')')
}
function lamp(c,p,side,tone){
 const s=p.s,x=p.x+side*s*1.805,y=p.y-s*.08
 if(x< -s||x>c.canvas.width+s)return
 const head=y-2.44*s,k=x-side*s*.46
 box(c,x-.055*s,y-.22*s,.11*s,.22*s,'#253f5a',ink,1)
 box(c,x-.025*s,head,.05*s,2.31*s,'#090f26')
 box(c,x-.013*s,head,.01*s,2.31*s,'#6581a0')
 line(c,x,head,k,head-.13*s,'#101931',.048*s)
 line(c,x,head+.27*s,k+side*.22*s,head-.08*s,'#142840',.029*s)
 box(c,k-.15*s,head-.16*s,.3*s,.09*s,'#0b1328')
 box(c,k-.135*s,head-.085*s,.27*s,.035*s,'#fff9e6')
 halo(c,k,head-.065*s,s*.41,tone,.37)
 halo(c,k,head-.065*s,s*.15,'250,253,255',.75)
}
function pylon(c,p,bridge){
 const s=p.s,x=p.x,y=p.y
 for(const side of [-1,1]){
  const a=x+side*1.89*s
  box(c,a-s*.105,y-3.68*s,s*.21,3.68*s,bridge?'#253c69':'#121e3c',ink,1.5)
  box(c,a-s*.076,y-3.6*s,s*.043,3.6*s,bridge?'#6696c5':'#31517c')
  for(let j=0;j<4;j++)box(c,a-s*.11,y-(j*.24+.4)*s,s*.22,.07*s,'#f4c54c')
  box(c,a-.055*s,y-3.73*s,.11*s,s*.075,'#ff4a7e')
 }
 box(c,x-s*2.08,y-3.49*s,s*4.16,.29*s,bridge?'#253962':'#081b38',ink,2)
 box(c,x-s*2.05,y-3.44*s,s*4.1,.048*s,bridge?'#82c4e0':'#284a68')
 for(let j=0;j<9;j++){
  const u=x+(j*.448-1.99)*s
  line(c,u,y-s*3.23,u+s*.2,y-s*3.39,ink,.036*s)
  line(c,u+s*.2,y-s*3.39,u+s*.41,y-s*3.23,ink,.036*s)
 }
 box(c,x-s*1.7,y-3.19*s,s*3.4,.033*s,bridge?'#98fbff':'#ffba6d')
}
function sideRail(c,a,b,side,n,zone){
 const l=side*1.61
 wall(c,a,b,l,0,.185,'#0c1931')
 wall(c,a,b,l,.025,.105,'#39506a')
 span(c,a,b,l,l+side*.103,'#667998',.18)
 wall(c,a,b,l,.15,.17,zone===1?'#71ecf5':'#9bb0ba')
 if(n%2===0)wall(c,a,b,l,.11,.138,zone===1?'#176eb5':'#07162a')
 if(zone===1){
  wall(c,a,b,l,.365,.422,'#192847')
  wall(c,a,b,l,.416,.43,'#81c7ed')
  box(c,a.x+l*a.s-.018*a.s,a.y-.43*a.s,.036*a.s,.34*a.s,'#132d51')
 }
 if(n%3===0){
  const x=a.x+l*a.s,y=a.y-.17*a.s
  box(c,x-.044*a.s,y-.06*a.s,.088*a.s,.08*a.s,'#0c1524')
  box(c,x-.024*a.s,y-.054*a.s,.048*a.s,.047*a.s,zone===0?'#ffcd57':'#47e7ff')
 }
}
// Foreground landmarks move with the road, independently from the distant panorama.
function lantern(c,p,side,n){
 const {x,y,s}=p,u=x+side*s*1.85,v=y-s*1.37
 box(c,u-.04*s,v,.08*s,s*1.4,'#4c183d',ink,1)
 box(c,u-.025*s,v,.022*s,s*1.33,'#ff7e6e')
 box(c,u-.21*s,v-.42*s,.42*s,.43*s,'#ef4956','#4a1236',.043*s)
 box(c,u-.16*s,v-.39*s,.32*s,.35*s,'#ffbe72')
 for(const i of [-1,0,1])line(c,u+i*.1*s,v-.39*s,u+i*.1*s,v-.04*s,'#ea6150',.018*s)
 box(c,u-.24*s,v-.02*s,.48*s,.06*s,'#381534')
 quad(c,[u-.35*s,v-.4*s,u-.1*s,v-.56*s,u+.1*s,v-.56*s,u+.35*s,v-.4*s],'#241330','#ff828e',.019*s)
 halo(c,u,v-.21*s,s*.72,'255,93,68',.63)
 halo(c,u,v-.21*s,s*.27,'255,245,163',.85)
}
function torii(c,p){
 const {x,y,s}=p
 for(const dir of [-1,1]){
  const u=x+dir*1.98*s
  box(c,u-.103*s,y-3.08*s,.206*s,3.08*s,'#b7314f','#2f1034',.032*s)
  box(c,u-.075*s,y-3.06*s,.04*s,3*s,'#ff835c')
  box(c,u-.14*s,y-.53*s,.28*s,.53*s,'#2e1838')
  box(c,u-.14*s,y-.55*s,.28*s,.05*s,'#ffbe77')
 }
 box(c,x-2.49*s,y-2.68*s,4.98*s,.155*s,'#ce3254','#31112a',.028*s)
 box(c,x-2.6*s,y-3.11*s,5.2*s,.18*s,'#f14f47','#511637',.025*s)
 quad(c,[x-2.82*s,y-3.35*s,x,y-3.2*s,x+2.82*s,y-3.35*s,x+2.62*s,y-3.10*s,x-2.62*s,y-3.10*s],'#1a1332','#f48d80',.026*s)
 box(c,x-.16*s,y-3.07*s,.32*s,.51*s,'#341a44','#ffd06c',.028*s)
}
function turbine(c,p,side,n,time){
 const s=p.s,x=p.x+side*(n%2?4.3:5.6)*s,y=p.y-s*(n%2?3.3:4.4)
 quad(c,[x-.032*s,y,x+.032*s,y,x+.108*s,p.y+s*.9,x-.108*s,p.y+s*.9],'#a597ac','#433a5e',.009*s)
 line(c,x-.02*s,y,x-.075*s,p.y+s*.9,'#fff0c9',s*.03)
 box(c,x-.24*s,p.y+s*.85,.48*s,.12*s,'#594964')
 box(c,x-.45*s,p.y+s*.98,.9*s,.022*s,'#ffd4aa')
 c.save();c.translate(x,y);c.rotate(time*.7+n*1.34);c.scale(s,s)
 for(let j=0;j<3;j++){
  c.rotate(tau/3)
  quad(c,[.06,-.027,.42,-.115,1.83,.05,.35,.058,.06,.025],'#ffeac5','#634764',.019)
  quad(c,[.22,.01,1.77,.045,.36,.056],'#b59093')
  quad(c,[1.56,.02,1.7,.035,1.74,.05,1.56,.05],'#fe785d')
 }
 circle(c,0,0,.122,'#fff3ce','#634764',.025);c.restore()
}
function overhead(c,a,b,side,n,roof){
 const k=side*2.18
 wall(c,a,b,k,0,3.64*roof,'#241e37')
 for(let j=0;j<5;j++){
  wall(c,a,b,k,.52*j+.34,.52*j+.51,j===3?'#cf5930':'#574454')
 }
 wall(c,a,b,k,2.99*roof,3.11*roof,n%2?'#fed690':'#8c5544')
 const u=a.x+a.s*k
 for(let j=0;j<4;j++)box(c,u-a.s*.06,a.y-a.s*(.23+j*.64),a.s*.12,a.s*.45,'#160f27')
 span(c,a,b,-2.18,2.18,'#171b36',3.62*roof)
 span(c,a,b,k*.5,k*.52,n%3?'#ffb25b':'#925336',3.6*roof)
}
export function city(c,cam,g,art){
 const {w,h,at,center,size,y,heading,turn}=cam,zone=g.zone
 cam.compact=art.compact
 const imgH=Math.max(h*.463,w*.527),imgW=imgH*2
 const skyLeft=clamp((w-imgW)*.5-size*(heading*4.6+turn*.73)+(zone-1)*(imgW-w)*.15,w-imgW,0)
 const panorama=zone>=3&&art.horizons
 if(panorama){
  const H=Math.max(h*(zone===3?.483:.49),w*.4),W=Math.max(w*1.06,2*H)
  const x=clamp((w-W)*.5-size*(heading*1.8+turn*.54),w-W,0)
  const top=zone===3?Math.min(0,h*.33-H*.71):h*.298-H*.81
  const sh=panorama.height/2
  c.drawImage(panorama,0,sh*(zone-3)+3,panorama.width,sh-6,x,top,W,H)
 }else c.drawImage(art.skyline,skyLeft,y+h*.085-imgH*.82,imgW,imgH)
 if(zone===1)box(c,0,0,w,y+h*.045,'#461f821f')
 if(zone===2)box(c,0,0,w,y+h*.05,'#ff56191a')
 const floor=ramp(c,0,y,0,h,'#374b76','#152142','#112240','#0a182f','#0b142c')
 if(zone===3)box(c,0,y+.062*h,w,h,ramp(c,0,y,0,h,'#38224f00','#371334','#24162e'))
 else if(zone===4){
  box(c,0,y+.017*h,w,h,ramp(c,0,y+h*.027,0,h*.39,'#faa88200','#98667e','#333f6a'))
  for(let i=0;i<(art.compact?60:165);i++){
   const v=hash(i*49),u=hash(i+20)
   box(c,w*u+Math.sin(i+g.t)*6,y+h*(.04+.43*v),w*(.001+.045*v),1+v,u>.52&&u<.8?'#ffdf91a4':'#ffd2b240')
  }
 }else box(c,0,y+.031*h,w,h,floor)
 if(zone===1){
  // Mirror the distant city lights across the bay.
  const horizon=y+.031*h
  c.save();c.beginPath();c.rect(0,horizon,w,h-horizon);c.clip()
  c.translate(0,2*horizon);c.scale(1,-1)
  c.globalAlpha=.46;c.drawImage(art.skyline,skyLeft,y+h*.085-imgH*.82,imgW,imgH)
  c.restore()
  for(let i=0;i<(art.compact?65:155);i++){
   const d=hash(i*87)**1.8
   const u=w*hash(i+2)+Math.sin(i+g.t)*4
   box(c,u,horizon+d*h*.57,w*(.001+.06*d)*hash(i*11),1+d*1.5,i%5?'#93dbff4a':'#f5abc456')
  }
 }
 const roadColors=[
  ['#50648d','#213659','#152b4a','#102342','#0b1c37'],
  ['#6789ab','#224066','#193756','#16253c','#0e1b37'],
  ['#9d624c','#513445','#352637','#241e39','#191931'],
  ['#9e5d8c','#533358','#302045','#221634','#211532'],
  ['#e8a880','#91657a','#534b63','#3d3e59','#232a47']
 ]
 const asphalt=ramp(c,0,y,0,h,...roadColors[zone])
 // Road base, curb and painted markings.
 let begin=Math.floor(g.m/3)-1
 for(let n=begin+36;n>=begin-1;n--){
  const z=3*n,a=at(z),b=at(z+3)
  span(c,a,b,-1.6,1.6,asphalt)
  span(c,a,b,-1.6,1.6,n%2===0?'#708ed308':'#030f2408')
  for(const side of [-1,1]){
   span(c,a,b,side*1.544,side*(zone===4?1.8:2.42),['#263552','#131e38','#432b31','#54203c','#624e6c'][zone])
   span(c,a,b,side*1.54,side*1.59,'#10182a')
   span(c,a,b,side*1.48,side*1.508,zone===0?'#eebc54':zone===1?'#50cbdb':'#ec8a5b')
   span(c,a,b,side*1.418,side*1.426,'#e3c88798')
   span(c,a,b,side*1.95,side*1.958,'#0c2038')
   span(c,a,b,side*.315,side*.35,'#010b1a22')
   if(n%2===0)span(c,a,b,side*.488,side*.512,'#bcd6e4bd')
   if(a.d<(art.compact?34:52)){
    const id=Math.floor((n+120)*.5)+side
    const color=zone===3?'#ff91c8':zone===4?'#ffc270':zone===2?'#ff773b':['#01eaff','#fe4187','#ffb344','#05a9ff'][id%4]
    span(c,a,b,side*1.24,side*1.57,color+'11')
    for(let j=0;j<(art.compact?3:9);j++){
     const l=side*(.83+hash(730*n+side*11+j)*.72)
     const t=hash(n*14+j),z2=z+2.95*t
     span(c,at(z2),at(z2+.03+hash(n*j+21)*.28),l,l+side*(.02+hash(n*26+j)*.18),color+(j%3?'3c':'75'))
    }
   }
  }
  if(n%14===9&&zone===0){
   for(let j=-6;j<=6;j++)span(c,a,b,j*.22-.065,j*.22+.065,'#cedbe438')
  }
  if(a.d<(art.compact?22:49)){
   for(let j=0;j<(art.compact?5:21);j++){
    let l=hash(55*n+j)*2.95-1.475,depth=z+hash(n*3+j*9)*2.98
    span(c,at(depth),at(depth+.08+hash(n*j+4)*.82),l,l+.006+hash(n*11+j)*.017,j%3?'#03152b2b':'#92c6f02d')
   }
  }
 }
 // Even on a very tall phone, overhead beams must project above the vanishing point.
 const clearance=(cam.ground-y)/size+1.48,roof=Math.max(1,clearance/3.16)
 // Scenic layers are drawn rear-to-front and occlude one another as the runner advances.
 for(let n=Math.floor(g.m/9)+9;n>=Math.floor(g.m/9)-1;n--){
  const z=n*9
  if(z+9<g.m-5)continue
  const a=at(Math.max(g.m-5,z)),b=at(z+9)
  for(const side of [-1,1]){
   if(zone===0)shops(c,cam,art.street,side,a,b,n)
   if(zone===2)overhead(c,a,b,side,n,roof)
   if(zone===3){
    wall(c,a,b,side*1.96,.51,.59,'#e94b5b')
    wall(c,a,b,side*1.96,.29,.35,'#ad2d4e')
    lantern(c,a,side,n)
   }
   if(zone===4&&n%4===(side>0?1:3)&&a.d>0)turbine(c,a,side,n,g.t)
   if(zone===1){
    const k=side*1.91,ey=(n%4===0?3.32:n%2===0?.79:1.54)*roof,ey2=((n+1)%4===0?3.32:(n+1)%2===0?.79:1.54)*roof
    const x=a.x+a.s*k,X=b.x+b.s*k
    line(c,x,a.y-a.s*ey,X,b.y-b.s*ey2,'#192749',Math.max(2,a.s*.039))
    line(c,x,a.y-a.s*ey,X,b.y-b.s*ey2,'#57ceed',Math.max(1,a.s*.014))
    line(c,x,a.y-a.s*ey,x,a.y,'#0e2740',Math.max(1,a.s*.03))
   }
   if(zone<3&&(((n+3)%2===0&&side===1)||((n+2)%2===0&&side===-1)))lamp(c,a,side,zone===1?'58,201,255':'255,181,82')
   if(zone===0&&a.d> -3){
    const l=2.025*side,mid=at(z+4.5)
    for(let j=0;j<2;j++){
     const t=2.32+j*.15
     line(c,a.x+l*a.s,a.y-t*a.s,mid.x+l*mid.s,mid.y-(t-.13)*mid.s,ink,1.05)
     line(c,mid.x+l*mid.s,mid.y-(t-.13)*mid.s,b.x+l*b.s,b.y-t*b.s,ink,1.05)
    }
   }
  }
  if(zone===1&&n%4===0||zone===2&&n%2===0||zone===3&&n%6===2){
   c.save();c.translate(0,a.y);c.scale(1,zone===3?Math.max(1,clearance/2.5):roof);c.translate(0,-a.y)
   if(zone===3)torii(c,a)
   else pylon(c,a,zone===1)
   c.restore()
  }
 }
 for(let n=begin+23;n>=begin-1;n--){
  const a=at(n*3),b=at(n*3+3)
  sideRail(c,a,b,-1,n,zone);sideRail(c,a,b,1,n,zone)
 }
 const tone=['#73a6e6','#73a6e6','#ffb766','#ff9acf','#ffc275'][zone]
 const fog=ramp(c,0,y-.045*h,0,y+.164*h,tone+'00',tone+'50',tone+'0c',tone+'00')
 box(c,0,y-.045*h,w,.21*h,fog)
 if(zone===3){
  for(let i=0;i<(art.compact?18:42);i++){
   const k=(hash(i*77)+g.t*.15)%1,v=h*k,x=w*hash(i+3)+Math.sin(i+g.t)*31
   c.beginPath();c.ellipse(x,v,1.8+k*3,.85+k,i+g.t*1.9,0,tau)
   c.fillStyle=i%3?'#ffc3e1b8':'#ff96c6a6';c.fill()
  }
 }
}
