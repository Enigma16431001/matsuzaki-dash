import {plan,W,H,point,directions,wall,clamp,distance,ray} from './game.js'
const PI=Math.PI
function wallTile(x,z,dir){
 if(x===1&&z===1&&dir===2)return 8
 if(z===1&&dir===3||z===H-2&&dir===1||x===1&&dir===2||x===W-2&&dir===0)return 2
 if([3,4,8,9].includes(z)&&[4,5,11,12].includes(x))return (z===3||z===8)&&dir===3?6:0
 const i=(x+z*3+dir)%6
 return i===1||i===4?1:i===2?5:0
}
// Coordinates are in 3 m units. Draw the building once, the moving objects every frame.
const white=[1,1,1],dark=[.21,.23,.24]
function builder(){
 const vertices=[]
 function tri(v,u,w,tint,tex,uv,normal,lit){
   for(const [i,p] of [v,u,w].entries())vertices.push(...p,...uv[i],...tint,...normal,tex,lit)
 }
 function quad(p,q,r,s,tex,tint=white,lit=0,uv=[0,0,1,1]){
  const a=q.map((n,i)=>n-p[i]),b=s.map((n,i)=>n-p[i])
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const l=Math.hypot(...n)||1
  for(let i=0;i<3;i++)n[i]/=l
  const [x,y,X,Y]=uv,tl=[x,y],tr=[X,y],br=[X,Y],bl=[x,Y]
  tri(p,q,r,tint,tex,[tl,tr,br],n,lit)
  tri(p,r,s,tint,tex,[tl,br,bl],n,lit)
 }
 function box(x,y,z,w,h,d,tex=-1,tint=dark,lit=0){
  const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z-d/2,k=z+d/2
  quad([l,t,k],[r,t,k],[r,b,k],[l,b,k],tex,tint,lit)
  quad([r,t,f],[l,t,f],[l,b,f],[r,b,f],tex,tint,lit)
  quad([l,t,f],[l,t,k],[l,b,k],[l,b,f],tex,tint,lit)
  quad([r,t,k],[r,t,f],[r,b,f],[r,b,k],tex,tint,lit)
  quad([l,t,f],[r,t,f],[r,t,k],[l,t,k],tex,tint,lit)
  quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],tex,tint,lit)
 }
 return {vertices,quad,box}
}
const steel=[.22,.29,.32]
function building(){
 const {vertices,quad,box}=builder()
 for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++){
  if(wall(x,z))continue
  const X=x+.5,Z=z+.5
  quad([x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1],3)
  quad([x,1,z],[x+1,1,z],[x+1,1,z+1],[x,1,z+1],4)
  const across=wall(x,z-1)||wall(x,z+1)
  if((x+z)%2===0){
    box(X,.977,Z,across?.46:.113,.039,across?.113:.46,-1,steel)
    for(const delta of [-.027,.027])box(X+(across?0:delta),.954,Z+(across?delta:0),across?.407:.018,.016,across?.018:.407,-1,[.51,.73,.88],(x+z)%4===0?1.1:.23)
  }
  directions.forEach(([dx,dz],dir)=>{
   if(!wall(x+dx,z+dz))return
   const tex=wallTile(x,z,dir)
   const local=(u,y,v=0)=>[X+dx*(.5-v)-dz*u,y,Z+dz*(.5-v)+dx*u]
   const rect=(u,y,v,w,h,d,...args)=>box(...local(u,y,v),dx?d:w,h,dx?w:d,...args)
   quad(local(-.5,1),local(.5,1),local(.5,0),local(-.5,0),tex)
   rect(0,.025,.008,1,.05,.016,-1,steel)
   rect(0,.962,.019,1,.078,.038,-1,steel)
   rect(0,.906,.031,1,.015,.06,-1,[.28,.29,.29])
   if(tex===2){
     for(const j of [-.494,-.163,.163,.494])rect(j,.62,.019,.017,.66,.032,-1,steel)
     rect(0,.28,.026,1,.026,.057,-1,steel)
   }
   if(tex===0)rect(0,.47,.018,1,.029,.036,7)
   if(tex===1||tex===8){
     for(const i of [-.483,.483])rect(i,.46,.018,.033,.92,.036,-1,[.22,.17,.16])
   }
   if(tex===8){
     rect(0,.87,.025,.42,.138,.041,-1,[.08,.26,.16])
     quad(local(-.196,.926,.051),local(.196,.926,.051),local(.196,.811,.051),local(-.196,.811,.051),10,white,1)
   }
   // Small beacon, metal mounting plate and conduit.
   if((x+z*3)%7===0||x===2&&z===1&&dir===1){
     rect(-.32,.62,.035,.16,.22,.06,-1,[.32,.12,.13])
     rect(-.32,.665,.076,.082,.067,.051,-1,[.97,.048,.018],1.3)
     rect(-.32,.86,.019,.012,.27,.02,-1,steel)
   }
   if([3,4,8,9].includes(z)&&[4,5,11,12].includes(x)&&dx!==0){
     rect(0,.255,.09,.55,.034,.18,7)
     for(const off of [-.245,.245])rect(off,.124,.11,.016,.25,.015,-1,steel)
     rect(.04,.145,.046,.33,.09,.041,7)
     rect(.15,.286,.08,.17,.026,.09,-1,[.53,.49,.41])
   }
  })
 }
 return new Float32Array(vertices)
}
function projection(c,g){
 const a=g.p.a,ratio=c.width/c.height
 const fy=1.22*Math.sqrt(Math.min(1.55,Math.max(.65,ratio/1.25))),fx=fy/ratio
 const eye=.524+Math.sin(g.walk*17)*(g.running?.012:.007)
 return {a,fx,fy,eye,co:Math.cos(a),si:Math.sin(a)}
}
function props(g){
 const {vertices,quad,box}=builder()
 for(const k of g.keys){
  if(k.got)continue
  const y=.406+Math.sin(g.t*2.5+k.i)*.018
  const color=[[1,.68,.125],[.15,.86,1],[1,.23,.35]][k.i]
  const a=g.t*1.9+k.i
  const w=.071,d=.018
  // Key bow, shaft and teeth, outlined in cold light.
  for(let i=0;i<12;i++){
    const f=i*PI/6,f1=(i+1)*PI/6
    const pt=(ang,r)=>[k.x+Math.cos(ang)*r*Math.cos(a),y+Math.sin(ang)*r,k.z+Math.cos(ang)*r*Math.sin(a)]
    quad(pt(f,w),pt(f1,w),pt(f1,w-d),pt(f,w-d),-1,color,1.7)
  }
  box(k.x,y-.138,k.z,.022,.16,.023,-1,color,1.6)
  for(const h of [0,.042])box(k.x+.024*Math.cos(a),y-.206+h,k.z+.024*Math.sin(a),.041,.02,.031,-1,color,1.5)
  box(k.x,.008,k.z,.175,.01,.175,-1,color,.66)
 }
 if(g.level){
   const f=g.foe,dx=g.p.x-f.x,dz=g.p.z-f.z
   const a=Math.atan2(dz,dx),w=.153,c=Math.sin(a)*w,s=-Math.cos(a)*w
   const t=g.stun>0?0:g.range<1.1?2:Math.floor(f.steps*4)%2?1:0
   const top=.714+(g.stun>0?-.045:Math.sin(f.steps*13)*.009)
   const u=t/3
   const q=(i,y)=>[f.x+i*c,y,f.z+i*s]
   quad(q(-1,top),q(1,top),q(1,.003),q(-1,.003),9,g.stun?[.62,.85,1]:white,g.stun?.8:.22,[u,0,u+1/3,1])
   box(f.x,.004,f.z,.26,.005,.2,-1,[.025,.025,.028])
 }
 return new Float32Array(vertices)
}

const vertex=`
attribute vec3 pos,tint,norm;
attribute vec2 tex,mat;
uniform vec3 eye;
uniform vec4 view;
uniform float pitch;
varying vec3 vWorld,vColor,vN;
varying vec2 vUv,vMat;
void main(){
 vec3 d=pos-eye;
 float f=dot(d.xz,view.xy);
 float r=dot(d.xz,vec2(-view.y,view.x));
 float z=f*cos(pitch)+d.y*sin(pitch);
 float y=d.y*cos(pitch)-f*sin(pitch);
 gl_Position=vec4(r*view.z,y*view.w,z*1.002-.036,z);
 vWorld=pos;vColor=tint;vN=norm;vUv=tex;vMat=mat;
}`
const fragment=`
precision highp float;
uniform sampler2D tiles,man,exitTex;
uniform vec3 eye;
uniform vec2 resolution;
uniform float time,flash,danger,lamp;
varying vec3 vWorld,vColor,vN;
varying vec2 vUv,vMat;
void main(){
 float t=vMat.x;
 vec3 base=vColor;
 if(t>9.5)base=texture2D(exitTex,vUv).rgb;
 else if(t>8.5){
    vec4 art=texture2D(man,vUv);
    if(art.a<.45)discard;
    base*=art.rgb;
 }else if(t>-.5){
    vec2 atlas=(vec2(mod(floor(t+.5),3.),floor((t+.5)/3.))+.01+vUv*.98)/3.;
    base*=texture2D(tiles,atlas).rgb;
 }
 vec3 toEye=eye-vWorld;
 float dist=length(toEye);
 vec2 xy=(2.*gl_FragCoord.xy-resolution)/min(resolution.x,resolution.y);
 float radius=length(xy);
 float core=1.-smoothstep(.12,.56,radius);
 float beam=lamp*(.54*core+.40*(1.-smoothstep(.44,.5,radius))+.18*(1.-smoothstep(.15,1.3,radius)));
 float facing=abs(dot(vN,normalize(toEye)));
 float torch=(.32+.68*facing)*beam/(.68+dist*dist*.12);
 vec2 coord=vWorld.xz;
 vec2 u=fract((coord-.5)*.5+.5)*2.-1.;
 float ceiling=max(0.,1.-.8*dot(u,u));
 float flicker=1.-.62*step(.987,sin(time*8.4)*sin(time*17.13));
 float v=vWorld.y;
 float ao=clamp(.53+min(v,1.-v)*3.2,.45,1.);
 if(abs(vN.y)>.7)ao=.91;
 vec3 cold=vec3(.157,.242,.36)*(.64+ceiling*.83*flicker);
 vec3 col=base*(ao*cold+vec3(.92,1.,1.08)*torch+vMat.y*flicker+flash*2.);
 vec2 b=vec2(2.82,1.91);
 float rd=length(vec3(coord.x-b.x,(v-.665)*.68,coord.y-b.y));
 col+=vec3(.76,.022,.007)*(.033/(.018+rd*rd))*(base+.17);
 if(t>1.5&&t<2.5)col+=vec3(.012,.044,.079)*(1.-smoothstep(.54,.7,vUv.y));
 if(t>2.5&&t<3.5){
    vec2 vr=toEye.xz/max(.12,eye.y);
    vec2 re=coord-vr*.948;
    vec2 dv=fract((re-.5)*.5+.5)*2.-1.;
    float spec=pow(max(0.,1.-dot(dv,dv)),12.);
    col+=vec3(.19,.35,.53)*spec*.53*flicker+vec3(.13,.24,.34)*beam*.19;
    float red=length(re-b);
    col+=vec3(.35,.012,.012)*.076/(.08+red*red);
 }
 float haze=1.-exp(-.028*dist*dist);
 col=mix(col,vec3(.012,.026,.048),haze);
 float corner=smoothstep(.28,1.47,radius);
 col*=1.-.66*corner;
 col+=vec3(.34,.004,.008)*danger*corner;
 float grain=fract(sin(dot(gl_FragCoord.xy+mod(time,2.),vec2(9.132,73.45)))*2392.2);
 gl_FragColor=vec4(col+(grain-.5)*.022,1.);
}`
function glScene(gl,assets){
 const {canvas}=gl
 const program=gl.createProgram()
 function compile(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const uniforms={}
 for(const name of ['eye','view','pitch','resolution','time','flash','danger','lamp','tiles','man','exitTex'])uniforms[name]=gl.getUniformLocation(program,name)
 const sign=document.createElement('canvas')
 sign.width=256;sign.height=72
 const pen=sign.getContext('2d')
 pen.fillStyle='#06834f';pen.fillRect(0,0,256,72);pen.fillStyle='#e5fff2';pen.font='bold 48px sans-serif';pen.textAlign='center';pen.fillText('非常口',128,54)
 ;[assets.tiles,assets.man,sign].forEach((src,i)=>{
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
  gl.uniform1i(uniforms[['tiles','man','exitTex'][i]],i)
 })
 const scene=building(),buffer=gl.createBuffer(),moving=gl.createBuffer()
 const attrs=[['pos',3,0],['tex',2,3],['tint',3,5],['norm',3,8],['mat',2,11]].map(([n,k,off])=>[gl.getAttribLocation(program,n),k,off])
 gl.enable(gl.DEPTH_TEST)
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,scene,gl.STATIC_DRAW)
 function draw(buf,len){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf)
  for(const [slot,k,off] of attrs){
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,k,gl.FLOAT,false,52,off*4)
  }
  gl.drawArrays(gl.TRIANGLES,0,len/13)
 }
 return (g,light)=>{
  const {co,si,fx,fy,eye}=projection(canvas,g)
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clearColor(.01,.018,.027,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(uniforms.eye,g.p.x,eye,g.p.z)
  gl.uniform4f(uniforms.view,co,si,fx,fy)
  gl.uniform2f(uniforms.resolution,canvas.width,canvas.height)
  gl.uniform1f(uniforms.pitch,g.p.pitch);gl.uniform1f(uniforms.time,g.t)
  gl.uniform1f(uniforms.danger,clamp((3-g.range)/2.5,0,1));gl.uniform1f(uniforms.flash,g.flash*2)
  gl.uniform1f(uniforms.lamp,light?1:0)
  draw(buffer,scene.length)
  const dyn=props(g)
  if(dyn.length){
   gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferData(gl.ARRAY_BUFFER,dyn,gl.DYNAMIC_DRAW)
   draw(moving,dyn.length)
  }
 }
}
// A textured software renderer keeps the same level playable if WebGL is disabled.
function software(c,assets){
 const ctx=c.getContext('2d',{alpha:false})
 const atlas=document.createElement('canvas')
 atlas.width=atlas.height=768
 const a=atlas.getContext('2d',{willReadFrequently:true})
 a.drawImage(assets.tiles,0,0,768,768)
 const pixels=a.getImageData(0,0,768,768).data
 let frame
 return (g,light)=>{
  const {p}=g,{co,si,fx,fy,eye}=projection(c,g)
  const w=c.width,h=c.height,f=fy*h/2,mid=h*.5+Math.tan(p.pitch)*f
  const near=Math.min(w,h)*.5
  if(frame?.width!==w||frame.height!==h)frame=ctx.createImageData(w,h)
  const out=frame.data
  const dx=2/(w*fx)
  for(let x=0;x<w;x++){
    const ra=(x-w*.5)*dx,rx=co-ra*si,rz=si+ra*co
    let i=Math.floor(p.x),j=Math.floor(p.z),t=0,dir=0
    const sx=Math.sign(rx),sz=Math.sign(rz),ax=1/(Math.abs(rx)||1e-9),az=1/(Math.abs(rz)||1e-9)
    let tx=(rx<0?p.x-i:i+1-p.x)*ax,tz=(rz<0?p.z-j:j+1-p.z)*az
    while(!wall(i,j)){
     if(tx<tz){i+=sx;t=tx;tx+=ax;dir=rx>0?0:2}
     else{j+=sz;t=tz;tz+=az;dir=rz>0?1:3}
    }
    const tile=wallTile(i-directions[dir][0],j-directions[dir][1],dir)
    const edge=dir%2?p.x+rx*t:p.z+rz*t
    const top=mid-(1-eye)*f/t,bottom=mid+eye*f/t
    const src=(tile%3)*256+Math.floor((edge-Math.floor(edge))*252)+2
    const dd=(x-w/2)**2
    for(let y=0;y<h;y++){
      let d=t,X=src,Y
      if(y<top||y>=bottom){
       d=(y<top?1-eye:eye)*f/Math.abs(y-mid)
       X=((p.x+rx*d)*256&255)+(y<top?256:0)
       Y=((p.z+rz*d)*256&255)+256
      }else Y=256*Math.floor(tile/3)+Math.floor(3+250*(y-top)/(bottom-top))
      const q=(X+Y*768)*4,l=(y*w+x)*4
      const r=(dd+(y-mid)**2)/(near*near)
      const beam=light?clamp(1.25-2.8*r,0,1)/(1+d*d*.14):0
      const lum=(.3+beam+g.flash*2)/(1+d*d*.055+r*.23)
      out[l]=pixels[q]*lum*.76
      out[l+1]=pixels[q+1]*lum*.92
      out[l+2]=pixels[q+2]*lum+12
      out[l+3]=255
    }
  }
  ctx.putImageData(frame,0,0)
  if(g.level&&g.visible){
   const d=(g.foe.x-p.x)*co+(g.foe.z-p.z)*si
   if(d>.1){
    const x=w*.5+f*((g.foe.z-p.z)*co-(g.foe.x-p.x)*si)/d
    const size=.715*f/d
    const frame=g.range<1.1?2:Math.floor(g.foe.steps*4)%2
    ctx.drawImage(assets.man,frame*320,0,320,740,x-size*.215,mid+(eye-.715)*f/d,size*.43,size)
   }
  }
 }
}
function projectionPoint(g,c,o,y){
 const {p}=g,{co,si,fy,eye}=projection(c,g)
 const x=o.x-p.x,z=o.z-p.z,d=x*co+z*si,r=z*co-x*si
 const depth=d*Math.cos(p.pitch)+(y-eye)*Math.sin(p.pitch)
 if(depth<.09)return null
 const s=fy*c.height*.5/depth
 return [c.width/2+r*s,c.height/2-((y-eye)*Math.cos(p.pitch)-d*Math.sin(p.pitch))*s,s]
}
function overlay(c,g,soft){
 const ctx=c.getContext('2d')
 ctx.clearRect(0,0,c.width,c.height)
 for(const obj of [...g.keys,{x:1.06,z:1.5,color:'#75ffc0',exit:true}]){
  if(obj.got||distance(g.p,obj)>7||!ray(g.p,obj))continue
  const projected=projectionPoint(g,c,obj,obj.exit?.665:.412)
  if(!projected)continue
  const [x,y,s]=projected,r=clamp(s*.195,20,145)
  if(x<-r||x>c.width+r)continue
  const glow=ctx.createRadialGradient(x,y,0,x,y,r)
  glow.addColorStop(0,obj.color+'88')
  glow.addColorStop(1,obj.color+'00')
  ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2)
  ctx.save();ctx.translate(x,y)
  ctx.fillStyle=obj.color;ctx.strokeStyle=obj.color
  ctx.shadowColor=obj.color;ctx.shadowBlur=10
  if(soft&&!obj.exit){
    ctx.lineWidth=clamp(s*.02,3,12);ctx.beginPath()
    ctx.arc(0,0,s*.062,0,PI*2);ctx.moveTo(0,s*.062);ctx.lineTo(0,s*.205);ctx.lineTo(s*.053,s*.205);ctx.stroke()
  }
  if(obj.exit||distance(g.p,obj)<4.35){
    const sz=clamp(s*.057,14,28)
    ctx.font='bold '+sz+'px sans-serif';ctx.textAlign='center'
    ctx.fillText(obj.exit?(g.count===3?'脱出':'正面玄関'):['一の鍵','二の鍵','三の鍵'][obj.i],0,-s*.12-5)
  }
  ctx.restore()
 }
}
export async function initScene(mount,hud){
 const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})
 const [tiles,man]=await Promise.all([load('materials.webp'),load('lurker.webp')])
 const assets={tiles,man}
 let surface=document.createElement('canvas'),render,soft=false
 try{
   const gl=surface.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'})
   if(gl){
    render=glScene(gl,assets)
    surface.addEventListener('webglcontextlost',e=>{e.preventDefault()})
    surface.addEventListener('webglcontextrestored',()=>{render=glScene(gl,assets)})
   }
 }catch{}
 if(!render){
  soft=true
  surface=document.createElement('canvas');render=software(surface,assets)
 }
 mount.replaceChildren(surface)
 function adjust(){
   const w=mount.clientWidth,h=mount.clientHeight
   if(!w||!h)return
   const factor=Math.min(window.devicePixelRatio||1,Math.sqrt((soft?200000:1024000)/(w*h)))
   surface.width=Math.max(1,Math.round(w*factor));surface.height=Math.max(1,Math.round(h*factor))
   hud.width=w;hud.height=h
 }
 adjust()
 new ResizeObserver(adjust).observe(mount)
 return (g,light)=>{render(g,light);overlay(hud,g,soft)}
}
