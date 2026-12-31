import {Dash,clamp,zones,MAX_GAP,CHARGE} from './runner.js'
import {createArt,render} from './art.js'
const $=id=>document.getElementById(id)
const write=(id,v)=>{const el=$(id);if(el.textContent!==String(v))el.textContent=v}
const get=key=>{try{return localStorage.getItem('matsuzaki-'+key)}catch{return null}}
const save=(key,v)=>{try{localStorage.setItem('matsuzaki-'+key,v)}catch{}}
const moves={ArrowUp:'up',KeyW:'up',Space:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}
const tips={jump:'ジャンプ',slide:'スライディング',block:'右へ移動',turn:'曲がり角'}
const ctx=$('scene').getContext('2d',{alpha:false})
const bestValue=()=>Math.max(0,parseInt(get('distance'),10)||0)
let art,game,width,height,swipe=null,mode='title',prev=0,ending=0,delay=0,particles=[],toastUntil=0
let muted=get('mute')==='1',sound,fxNoise,master,lastStep=-1,oldBest=0,dirty=false,scaleCap=2,slow=0
// Small original procedural sound effects. Sound starts only after an intentional user action.
function unlock(){
 if(muted)return
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return
 try{
  if(!sound){
   sound=new Audio()
   master=sound.createGain();master.gain.value=.35;master.connect(sound.destination)
   fxNoise=sound.createBuffer(1,Math.round(sound.sampleRate*1.25),sound.sampleRate)
   const buf=fxNoise.getChannelData(0)
   for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
  }
  sound.resume().catch(()=>{})
 }catch{}
}
function soundFx(name){
 if(!sound||!master||muted)return
 const beep=(freq,to,duration,volume,noise=false,offset=0)=>{
  const t=sound.currentTime+offset,src=noise?sound.createBufferSource():sound.createOscillator()
  const osc=noise?sound.createBiquadFilter():src
  if(noise){src.buffer=fxNoise;osc.type='lowpass';src.connect(osc)}else src.type='sine'
  osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration)
  const vol=sound.createGain()
  vol.gain.setValueAtTime(.00001,t);vol.gain.exponentialRampToValueAtTime(volume,t+.008);vol.gain.exponentialRampToValueAtTime(.00001,t+duration)
  osc.connect(vol);vol.connect(master);src.start(t);src.stop(t+duration+.01)
 }
 switch(name){
  case 'coin':beep(990,1560,.16,.21);beep(2030,1830,.12,.065,false,.03);break
  case 'select':beep(330,810,.15,.22);break
  case 'step':beep(870,260,.09,.17,true);beep(100,54,.08,.08);break
  case 'jump':beep(320,2800,.32,.44,true);beep(162,525,.29,.075);break
  case 'slide':beep(3200,350,.51,.4,true);break
  case 'land':beep(720,120,.16,.46,true);break
  case 'hit':beep(1200,90,.63,.95,true);beep(160,45,.45,.44);break
  case 'smash':beep(890,300,.22,.66,true);break
  case 'end':beep(500,55,.89,.38);beep(2400,95,1.14,.97,true);break
  case 'guard':case 'shield':beep(483,1430,.42,.16);beep(720,1390,.23,.19,false,.055);break
  case 'boost':case 'turn':beep(235,2522,.98,.76,true);beep(120,780,.49,.32);break
  case 'turnOK':case 'milestone':beep(870,1040,.35,.14);break
  case 'alert':beep(448,300,.27,.14);break
 }
}
function toast(str,color='#d5ff26',time=1){
 write('callout',str);$('callout').style.color=color;toastUntil=game.t+time
}
function burst(x,y,color,n=11){
 for(let i=0;i<n;i++){
  const a=i*2.399
  particles.push({t:game.t,life:.26+Math.random()*.24,x,y,color,dx:Math.cos(a)*(.36+Math.random()*.55),dy:Math.sin(a)*.57+.88})
 }
}
function effect(name,data){
 soundFx(name)
 switch(name){
  case 'coin':burst(data.lane,.57+data.height,'#ffeb65',7);break
  case 'guard':burst(game.x,1,'#87faff',21);toast('シールド発動！','#62ecff');break
  case 'shield':burst(game.x,.6,'#7bfaff',18);toast('シールド獲得！','#8cf7ff');break
  case 'boost':burst(game.x,.7,'#fffd78',27);toast('無敵ダッシュ！','#ffec53',1.3);break
  case 'hit':
   burst(game.x,.7,'#ff7b54',22);toast('放射線が接近！','#ff9962',1.3);break
  case 'turn':toast(zones[game.zone===2?0:game.zone+1],'#b2fbff',1.5);break
  case 'smash':burst(game.x,.55,'#ffe272',24);break
  case 'milestone':if(game.t>toastUntil)toast(data+' m 突破！',undefined,.97);break
  case 'end':
   ending=0;switchMode('caught');break
 }
}
async function images(){
 const names=['run','street','skyline']
 const pairs=await Promise.all(names.map(async name=>{
  const img=new Image();img.src=name+'.webp';await img.decode()
  return [name,img]
 }))
 return createArt(Object.fromEntries(pairs))
}
let loading
function prepare(){
 loading=images().then(a=>{art=a;return true}).catch(()=>false)
}
function layout(){
 width=$('app').clientWidth;height=$('app').clientHeight
 if(width<1||height<1)return
 const scale=Math.min(devicePixelRatio||1,scaleCap,Math.sqrt(1900000/(width*height)))
 ctx.canvas.width=Math.round(width*scale);ctx.canvas.height=Math.round(height*scale)
 ctx.setTransform(scale,0,0,scale,0,0);ctx.lineJoin='round'
 dirty=true
}
function switchMode(next){
 mode=next;swipe=null;prev=0;dirty=true
 $('app').dataset.mode=mode
 $('splash').hidden=!['title','loading','manual'].includes(next)
 $('splash').inert=next!=='title'
 $('hud').hidden=!['run','resume'].includes(next)
 $('toolbar').hidden=!['title','run'].includes(next)
 $('pause').hidden=next!=='run'
 $('veil').hidden=!['manual','pause','end'].includes(next)
 $('resume').hidden=next!=='resume'
 $('scene').hidden=!$('splash').hidden
}
function setSound(){
 const b=$('sound');b.setAttribute('aria-pressed',String(!muted))
 b.querySelector('use').setAttribute('href',muted?'#i-mute':'#i-audio')
 if(master)master.gain.value=muted?0:.35
}
function title(){
 switchMode('title');write('best',bestValue().toLocaleString('ja-JP'))
}
async function play(){
 if(mode==='loading')return
 unlock();soundFx('select')
 if(!art){
  switchMode('loading');$('start').querySelector('span').textContent='準備中…'
  const ready=await loading
  $('start').querySelector('span').textContent='スタート'
  if(!ready){title();$('error').hidden=false;prepare();return}
 }
 $('error').hidden=true;toastUntil=0;oldBest=bestValue();lastStep=-1;particles=[]
 game=new Dash(Date.now()^Math.floor(Math.random()*1e8),effect,true)
 switchMode('run');layout();updateHud()
 if(document.hidden)dialog('pause')
}
function dialog(type){
 if(type==='pause'&&mode!=='run')return
 switchMode(type)
 const help=type==='manual',pause=type==='pause',result=type==='end'
 $('panel').scrollTop=0
 $('guide').hidden=!help;$('result').hidden=!result;$('paused').hidden=!pause
 $('share').hidden=!result;$('retry').hidden=!pause;$('copy').hidden=true
 write('panelTitle',help?'遊び方':pause?'一時停止':'放射線に追いつかれた！')
 $('go').querySelector('span').textContent=help?'スタート':pause?'続きから':'もう一度'
 $('go').querySelector('use').setAttribute('href',result?'#i-retry':'#i-play')
 if(pause)write('paused',Math.floor(game.m)+' m　/　'+zones[game.zone])
 if(result){
  const score=Math.floor(game.m),top=Math.max(oldBest,score)
  $('record').hidden=score<=oldBest
  if(score>oldBest)save('distance',score)
  write('finalMeters',score.toLocaleString('ja-JP')+' m');write('top',top.toLocaleString('ja-JP')+' m')
  write('count',game.coins)
  const feedback={'車両':'赤い車は左右にかわそう！','バリケード':'黄色い柵が近づいたらジャンプ！','低いゲート':'水色の門は下に滑り込もう！','曲がり角':'矢印が出たらその方向に曲がろう！','放射線':'稲妻を集めて放射線を引き離そう！'}
  write('reason',feedback[game.lastHit]||'')
 }
}
function proceed(){
 if(mode==='pause'){
  unlock();delay=2.1;write('resume',3);switchMode('resume')
 }else if(['manual','end'].includes(mode))play()
}
function pauseOrResume(){
 if(mode==='run')dialog('pause')
 else if(mode==='resume'){switchMode('run');dialog('pause')}
 else if(mode==='pause')proceed()
 else if(mode==='manual')title()
}
function updateHud(){
 const g=game
 write('dist',Math.floor(g.m).toLocaleString('ja-JP'))
 write('amount',g.coins)
 write('district',zones[g.zone])
 $('guard').hidden=!g.shield
 $('power').style.transform='scaleX('+(g.rush>0?g.rush/4.5:g.charge/CHARGE)+')'
 $('energy').classList.toggle('full',g.rush>0)
 write('meters',Math.ceil(g.gap)+' m')
 $('gap').style.transform='scaleX('+clamp(g.gap/MAX_GAP)+')'
 $('threat').classList.toggle('near',g.gap<11)
 const a=g.prompt,el=$('prompt')
 const active=!!(a&&!a.ok&&!g.rush&&a.distance>.03)
 el.hidden=!active
 if(active){
  const turn=a.kind==='turn'
  const urgent=turn||a.ready
  el.style.setProperty('--cue',turn?'#dcff2b':a.kind==='slide'?'#62efff':a.kind==='jump'?'#ffce46':'#fff490')
  el.style.setProperty('--dir',({up:0,down:180,left:-90,right:90})[a.move]+'deg')
  el.classList.toggle('now',urgent)
  const dir=({left:'左',right:'右',up:'上',down:'下'})[a.move]
  const touch=matchMedia('(pointer:coarse)').matches
  const vertical=a.kind==='jump'||a.kind==='slide'
  const instruction=touch?dir+'にスワイプ':dir+'キー / '+dir+'にドラッグ'
  write('motion',turn?dir+'に曲がれ！':tips[a.kind])
  write('action',!urgent?'合図を待とう':(vertical?'今！ ':'')+instruction)
 }
 $('callout').hidden=active||g.t>toastUntil
}
function loop(now){
 requestAnimationFrame(loop)
 if(!game||document.hidden||!art||!$('splash').hidden)return
 if(!dirty&&!['run','caught','resume'].includes(mode))return
 const dt=prev?Math.min(.095,(now-prev)*.001):0
 prev=now
 if(mode==='run'){
  if(dt>.044)slow++;else slow=Math.max(0,slow-1)
  if(slow>=9&&scaleCap>.9){
   scaleCap=Math.max(.9,Math.min(scaleCap,devicePixelRatio||1)*.78)
   art.compact=scaleCap<=1.25;slow=0;layout()
  }
  const oldTime=game.t
  game.update(dt)
  const step=Math.floor(game.stride*2)
  if(step>lastStep&&!game.sliding&&game.jump===0&&step%2===0)soundFx('step')
  if(game.gap<10&&Math.floor(game.t*1.5)!==Math.floor(oldTime*1.5))soundFx('alert')
  lastStep=step
  particles=particles.filter(p=>p.t+p.life>game.t)
  updateHud()
 }else if(mode==='caught'){
  ending+=dt
  if(ending>=.88){dialog('end');return}
 }else if(mode==='resume'){
  delay-=dt
  if(delay<=0)switchMode('run')
  else write('resume',Math.ceil(delay/.7))
 }
 if(mode==='run'||mode==='caught'||dirty){
  render(ctx,width,height,game,art,particles,mode==='end'?.16:clamp(ending/.78))
 }
 dirty=false
}
function swipeMove(e){
 if(!swipe||swipe.id!==e.pointerId||mode!=='run')return
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
 if(Math.max(Math.abs(dx),Math.abs(dy))<clamp(Math.min(width,height)*.049,13,34))return
 const action=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy<0?'up':'down'
 game.act(action);swipe=null
}
$('scene').addEventListener('pointerdown',e=>{
 if(mode!=='run'||e.button!==0)return
 swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
 $('scene').setPointerCapture?.(e.pointerId)
})
window.addEventListener('pointermove',swipeMove)
window.addEventListener('pointerup',e=>{swipeMove(e);if(e.pointerId===swipe?.id)swipe=null})
window.addEventListener('pointercancel',()=>swipe=null)
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code in moves||['Enter','Escape','KeyP'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){pauseOrResume();return}
 if(mode==='run'&&moves[e.code])game.act(moves[e.code])
 else if(['Enter','Space'].includes(e.code)){
  if(mode==='title')play()
  else if(mode==='pause'||mode==='end'||mode==='manual')proceed()
 }
})
$('start').onclick=play
$('manual').onclick=()=>dialog('manual')
$('go').onclick=proceed
$('home').onclick=title
$('retry').onclick=play
$('pause').onclick=pauseOrResume
$('sound').onclick=()=>{muted=!muted;save('mute',muted?1:0);unlock();setSound();soundFx('select')}
$('share').onclick=async()=>{
 const url='https://enigma16431001.github.io/matsuzaki-dash/'
 const text='マツザキダッシュで '+Math.floor(game.m)+' m 逃げ切った！　稲妻 '+game.coins+' 個'
 try{
  if(navigator.share){await navigator.share({title:'マツザキダッシュ',text,url});return}
  await navigator.clipboard.writeText(text+' '+url);write('copy','記録とリンクをコピーしました')
 }catch(err){
  if(err.name==='AbortError')return
  write('copy',text+' '+url)
 }
 $('copy').hidden=false
}
for(let i=0;i<23;i++){
 const spark=document.createElement('span'),s=1+i%4
 spark.style.cssText='left:'+((i*37.1)%98)+'%;bottom:'+((i*23.4)%65)+'%;width:'+s+'px;height:'+s+'px;animation-duration:'+(3+i%5)+'s;animation-delay:-'+(i*.73)+'s'
 $('embers').append(spark)
}
function suspend(){if(mode==='run'||mode==='resume')pauseOrResume()}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
window.addEventListener('resize',layout)
window.visualViewport?.addEventListener('resize',layout)
playback()
function playback(){
 layout();setSound();title();prepare();requestAnimationFrame(loop)
}
