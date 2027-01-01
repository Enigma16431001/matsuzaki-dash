import {fresh,modes,W,H,plan,guide,distance,readTime,clamp,update,fire} from './game.js'
import {initScene} from './render.js'
const $=s=>document.querySelector(s)
const dialog=$('#panel'),ambient=$('#ambient'),bag=$('#bag'),home=$('#home'),world=$('#world')
const icons={
 gear:'<circle cx="12" cy="12" r="3.3"/><path d="m9 4 1-2h4l1 2 2 1 2-.3 2.4 3.8L20 11v2l1.4 2.5-2.4 3.8-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2.4-3.8L4 13v-2L2.6 8.5 5 4.7l2 .3Z"/>',
 sound:'<path d="M3 10h4l5-5v14l-5-5H3Z M16 8q4 4 0 8m3-11q6 7 0 14"/>',
 mute:'<path d="M2 10h4l5-5v14l-5-5H2ZM15 9l6 6m-6 0 6-6"/>',
 north:'<path d="m12 2 9 19-9-5-9 5Z" fill="currentColor"/>',
 arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',
 key:'<circle cx="16" cy="8" r="5"/><path d="M12 12 3 21m2-2 3 3m0-6 2 2"/>',
 map:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3ZM8 3v15m8-12v15"/>',
 run:'<circle cx="15" cy="4" r="2"/><path d="m4 11 3-4 5 1 4 4 5-1m-8-3-3 6 5 2 3 6M2 19l5-1 3-4"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3.6"/>',
 pulse:'<path d="M13 2 4 14h7l-1 8 10-13h-8Z" fill="currentColor"/>',
 turn:'<path d="M7 8 2 13l5 5m-5-5h13a5 5 0 0 0 0-10h-2M16 17v4"/>'
}
const svg=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`
for(const n of document.querySelectorAll('[data-icon]'))n.insertAdjacentHTML('afterbegin',svg(n.dataset.icon))
const btn=(id,text,cls='')=>`<button data-do="${id}" class="${cls}">${text}</button>`
const config={level:1,sound:true,jump:true,assist:true,sense:1,best:[0,0,0]}
try{Object.assign(config,JSON.parse(localStorage.getItem('mz.escape.1')||'{}'))}catch{}
const save=()=>{try{localStorage.setItem('mz.escape.1',JSON.stringify(config))}catch{}}
let g,phase='home',render,ctx,stereo,bagGain,requestId=0,stamp=0,step=0,beat=0,shockTimer,exitFrom='pause',lastDraw=0
let stick=null,look=null,dash=null,move=[0,0],cached='',lastMap=-1
const keys=new Set(),pad=$('#stick'),knob=$('#knob'),swipe=$('#look')
const desktop=matchMedia('(pointer:fine)')
function soundIcon(){
 for(const n of document.querySelectorAll('[data-do=sound]')){
  n.innerHTML=svg(config.sound?'sound':'mute')
  n.setAttribute('aria-label',config.sound?'音をオフにする':'音をオンにする')
 }
}
function sounds(on){
 soundIcon()
 if(!on||!config.sound||document.hidden){ambient.pause();bag.pause();return}
 try{
  if(!ctx&&window.AudioContext){
   ctx=new AudioContext()
   const source=ctx.createMediaElementSource(bag)
   bagGain=ctx.createGain()
   bagGain.gain.value=0
   source.connect(bagGain)
   if(ctx.createStereoPanner){
    stereo=ctx.createStereoPanner()
    bagGain.connect(stereo).connect(ctx.destination)
   }else bagGain.connect(ctx.destination)
  }
  ctx?.resume().catch(()=>{})
 }catch{}
 ambient.volume=.94
 if(bagGain)bagGain.gain.value=0
 else bag.volume=0
 ambient.play().catch(()=>{})
 if(g?.level)bag.play().catch(()=>{})
}
function fx(f,low,t=.16,v=.08,type='sine'){
 if(!ctx||!config.sound||document.hidden)return
 const o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime
 o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(low,now+t)
 gain.gain.value=.00001;gain.gain.exponentialRampToValueAtTime(v,now+.014)
 gain.gain.exponentialRampToValueAtTime(.0001,now+t)
 o.connect(gain).connect(ctx.destination);o.start();o.stop(now+t)
}
function soundscape(){
 if(!config.sound)return
 if(g.walk>step){step=g.walk+.28;fx(109,39,.13,.051,'triangle')}
 if(!g.level)return
 const k=clamp((7.5-g.range)/6.6,0,1)
 const volume=g.stun||!g.started?0:Math.min(.93,k*k*.95)
 if(bagGain)bagGain.gain.setTargetAtTime(volume,ctx.currentTime,.04)
 else bag.volume=volume
 if(stereo)stereo.pan.value=Math.sin(Math.atan2(g.foe.z-g.p.z,g.foe.x-g.p.x)-g.p.a)
 if(g.range<4&&g.t>beat&&g.started){
  beat=g.t+.42+g.range*.146;fx(117,43,.27,.14)
 }
}
function panel(head,body,back='close'){
 exitFrom=back
 dialog.innerHTML=`<article><div class="bar"><h2>${head}</h2>${back?`<button aria-label="閉じる" data-do="${back}">${svg('close')}</button>`:''}</div>${body}</article>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function menu(){
 phase='home';dialog.close();world.hidden=true;home.hidden=false;clearInput();sounds(false)
 clearTimeout(shockTimer);$('#shock').hidden=true;cancelAnimationFrame(requestId)
}
function intro(){
 const best=config.best[config.level]
 panel('午前零時、旧校舎。',`<p>閉まった玄関には、鍵穴が三つ。<br>廊下の奥で、銀のバッグが擦れる音がした。</p>
 <div class="tags">${modes.map((m,i)=>btn('mode'+i,m,config.level===i?'on':'')).join('')}</div>
 <div class="note">${['マツザキのいない校舎。操作や道順を練習できます。','銀のバッグの音が近づいたら、走って離れよう。','走るあなたを、マツザキはどこまでも追い続ける。'][config.level]}${best?'<br>最速脱出　'+readTime(best):''}</div>
 <p class="lead">${config.level&&config.jump?'捕まると顔が大きく映ります。設定で変更できます。':'光る鍵を3本集め、正面玄関へ。'}</p>
 ${btn('go','校舎に入る '+svg('arrow'),'red')}<div class="split">${btn('helpIntro','操作方法','link')}${btn('settingsIntro','設定','link')}</div>`)
}
function help(back='close'){
 panel('操作方法',`<p>鍵を3本拾い、緑の正面玄関へ戻ろう。矢印は最寄りの鍵、最後は出口に向く。校内図を開いている間は時間が止まる。</p>
 <dl><dt>移動</dt><dd>左のパッドを倒す。右側の画面をなぞると周囲を見渡せる。</dd>
 <dt>走る</dt><dd>移動しながら「走る」を長押しするか、パッドの外まで指を滑らせる。青い体力ゲージは歩くと回復。</dd>
 <dt>閃光</dt><dd>見通しの良い場所で約16m以内のマツザキを4.5秒間止める。再使用まで13秒。</dd>
 <dt>振り返る</dt><dd>その場で180度回転。すぐ背後にいるかも。</dd></dl>
 <p class="lead">PCではWASDで移動、左右キーかドラッグで視点移動。Shiftで走り、Spaceで閃光、Rで反転、Mで地図、Escで一時停止。</p>
 ${btn(back,'戻る','red')}`,back)
}
function settings(back='close'){
 const toggle=(name,key)=>btn(key==='sound'?'soundSwitch':key,`${name}<b>${config[key]?'オン':'オフ'}</b>`,'setting')
 panel('設定',`${toggle('サウンド','sound')}${toggle('捕まったときの顔のアップ','jump')}${toggle('道案内の矢印','assist')}
 <label class="range">視点の感度 <input type="range" min=".45" max="1.6" step=".05" value="${config.sense}"></label>
 <p class="lead">設定とベストタイムはこのブラウザに保存されます。</p>${btn(back,'戻る','red')}`,back)
}
dialog.addEventListener('input',e=>{if(e.target.type==='range'){config.sense=Number(e.target.value);save()}})
function clearInput(){
 stick=look=dash=null;move=[0,0];knob.style.transform='';keys.clear()
 $('#dash').classList.remove('held')
}
function pause(which='pause'){
 if(phase!=='play'&&phase!=='pause')return
 phase='pause';cancelAnimationFrame(requestId);clearInput();sounds(false)
 if(which==='map'){
  panel('旧校舎　校内図',`<canvas id="floor" width="640" height="496"></canvas><div class="legend"><span>▲ 現在地</span><span>◆ 鍵</span><span>■ 玄関</span></div>
   <p class="lead">${g.count===3?'玄関のロックが外れた。緑の印へ戻ろう。':'残りの鍵は'+(3-g.count)+'本。'+(config.assist?'点線が次の目的地までの道順。':'')}</p>${btn('resume','探索に戻る','red')}`,'resume')
  drawMap()
 }else panel('一時停止',`<p>${modes[g.level]}　／　鍵 ${g.count} / 3　／　${readTime(g.t)}</p>
 ${btn('resume','探索に戻る','red')}<div class="split">${btn('helpPause','操作方法')}${btn('settingsPause','設定')}</div>${btn('quit','タイトルに戻る','link')}`,'resume')
}
function drawMap(){
 const c=$('#floor').getContext('2d'),k=36,l=14,j=14
 c.fillStyle='#0a0f15';c.fillRect(0,0,640,496)
 for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(plan[z][x]==='.'){
  c.fillStyle='#324958';c.fillRect(l+x*k,j+z*k,k+1,k+1)
 }
 const coord=p=>[l+p.x*k,j+p.z*k]
 if(config.assist){
   c.setLineDash([6,6]);c.strokeStyle='#8be2dc';c.lineWidth=3;c.beginPath();c.moveTo(...coord(g.p))
   for(const p of guide(g).path)c.lineTo(...coord(p))
   c.stroke();c.setLineDash([])
 }
 c.fillStyle='#63f7ad';c.fillRect(l+k+3,j+k+2,8,k-4)
 for(const key of g.keys)if(!key.got){c.save();c.translate(...coord(key));c.rotate(Math.PI/4);c.fillStyle=key.color;c.fillRect(-8,-8,16,16);c.restore()}
 c.translate(...coord(g.p));c.rotate(g.p.a)
 c.beginPath();c.moveTo(17,0);c.lineTo(-13,11);c.lineTo(-7,0);c.lineTo(-13,-11);c.closePath();c.fillStyle='white';c.strokeStyle='#080d13';c.lineWidth=3;c.stroke();c.fill()
}
async function start(){
 phase='loading';g=fresh(config.level);step=beat=0;cached='';lastMap=-1
 clearInput();sounds(true);home.hidden=true;world.hidden=false;$('#shock').hidden=true
 if(!render){
   panel('旧校舎','<p>校舎に入っています…</p>',null)
   try{render=await initScene($('#view'),$('#fx'))}
   catch{sounds(false);panel('読み込みに失敗しました','<p>通信を確認してください。</p>'+btn('go','もう一度試す','red'),'home');return}
 }
 $('#pulse').hidden=!g.level
 $('#dash').title='長押しで走る'
 resume()
}
function resume(){
 dialog.close();phase='play';clearInput();sounds(true)
 if(document.hidden){pause();return}
 stamp=performance.now();lastDraw=0;cancelAnimationFrame(requestId);requestId=requestAnimationFrame(loop)
}
function end(){
 phase='end'
 clearInput();sounds(false)
 if(g.status==='escaped'){
  const record=!config.best[g.level]||g.t<config.best[g.level]
  if(record){config.best[g.level]=g.t;save()}
  fx(320,820,.63,.08)
  panel('脱出成功',`<p>夜風が頬をなでた。校舎の向こうに朝日が昇る。<br>${g.level?'銀のバッグの音は、もう聞こえない。':'次は、誰かが待っている。'}</p>
   <div class="result">${readTime(g.t)}<small>${modes[g.level]}　／　${record?'自己ベスト':'最速 '+readTime(config.best[g.level])}</small></div>
   ${btn('intro','もう一度挑む','red')}${btn('home','タイトルへ','link')}`,null)
 }else{
  fx(131,37,.46,.095,'sawtooth')
  if(config.jump)$('#shock').hidden=false
  shockTimer=setTimeout(()=>{
   $('#shock').hidden=true
   panel('見つかった。',`<p>銀のバッグが、すぐ隣で鳴った。</p>
    <div class="result">${readTime(g.t)}<small>回収した鍵　${g.count} / 3</small></div>
    <p class="lead">${g.charge>0?'迷ったら校内図を開いて、追い詰められる前に別の道へ。':'近づかれたら「閃光」で足止めし、横をすり抜けよう。'}</p>
    ${btn('go','もう一度挑む','red')}${btn('home','タイトルへ','link')}`,null)
  },config.jump?740:190)
 }
}
const pressed=(...codes)=>Number(codes.some(k=>keys.has(k)))
function loop(now){
 if(phase!=='play')return
 const dt=clamp((now-stamp)*.001,0,.11)
 stamp=now
 const before=g.count
 const input={x:move[0]+pressed('KeyD')-pressed('KeyA'),y:move[1]+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown'),turn:pressed('ArrowRight')-pressed('ArrowLeft'),sprint:dash!==null||pressed('ShiftLeft','ShiftRight')||Math.hypot(...move)>1.27}
 update(g,input,dt)
 if(g.count!==before)fx(620,1270,.34,.095)
 if(g.status!=='play'){end();return}
 if(now-lastDraw>=15){
   render(g,true);hud();soundscape();lastDraw=now
 }
 requestId=requestAnimationFrame(loop)
}
function hud(){
 const time=readTime(g.t)
 if(cached!==time+g.count){
    $('#clue').innerHTML=svg('key')+'<b>'+g.count+' / 3</b>　'+(g.count===3?'玄関へ戻れ':'鍵を集めろ')
    $('#watch').textContent=time+'　／　'+modes[g.level]
    cached=time+g.count
 }
 const way=$('#way')
 way.hidden=!config.assist
 if(config.assist&&(lastMap<0||g.t-lastMap>.065||!g.started)){
  const t=guide(g);lastMap=g.t
  way.querySelector('i').style.transform='rotate('+t.angle+'rad)'
  way.querySelector('span').textContent=t.meters+' m'
 }
 $('#notice').textContent=g.ttl?g.message:''
 $('#alert').textContent=g.stun?'足止め中　'+Math.ceil(g.stun):g.range<2.8?'すぐ近くにいる':g.range<5.6?'カサ…　カサ…':''
 $('#alert').classList.toggle('danger',g.range<2.8&&!g.stun)
 $('#guide').textContent=g.started?'':desktop.matches?'WASD で移動　／　ドラッグで視点移動':'左のパッドで移動　／　右側をなぞって見回す'
 $('#pulse').disabled=g.charge>0
 $('#pulse span').textContent=g.charge>0?Math.ceil(g.charge)+'秒':'閃光'
 $('.energy i').style.width=g.breath*100+'%'
 $('#leftLabel').textContent=g.winded?'息切れ':g.running?'走行中':'移動'
}
function stickMove(e){
 const rect=pad.getBoundingClientRect(),r=rect.width*.39
 let x=(e.clientX-rect.left-rect.width*.5)/r,y=(e.clientY-rect.top-rect.height*.5)/r
 const len=Math.max(1,Math.hypot(x,y))
 move=[x,-y]
 knob.style.transform=`translate(${x*r/len*.89}px,${y*r/len*.89}px)`
}
pad.addEventListener('pointerdown',e=>{
 if(phase!=='play'||stick!==null)return
 stick=e.pointerId;pad.setPointerCapture(stick);stickMove(e)
})
swipe.addEventListener('pointerdown',e=>{
 if(phase!=='play'||look)return
 look={id:e.pointerId,x:e.clientX,y:e.clientY};swipe.setPointerCapture(e.pointerId)
})
$('#dash').addEventListener('pointerdown',e=>{
 if(phase!=='play')return
 dash=e.pointerId;e.currentTarget.setPointerCapture(dash);$('#dash').classList.add('held')
})
world.addEventListener('pointermove',e=>{
 if(phase!=='play')return
 if(e.pointerId===stick)stickMove(e)
 if(e.pointerId===look?.id){
  const factor=config.sense*3.66/Math.min(innerWidth,innerHeight)
  g.p.a+=(e.clientX-look.x)*factor
  g.p.pitch=clamp(g.p.pitch-(e.clientY-look.y)*factor*.54,-.57,.48)
  look.x=e.clientX;look.y=e.clientY
 }
})
for(const name of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(name,e=>{
 if(e.pointerId===stick){stick=null;move=[0,0];knob.style.transform=''}
 if(e.pointerId===look?.id)look=null
 if(e.pointerId===dash){dash=null;$('#dash').classList.remove('held')}
})
world.oncontextmenu=e=>e.preventDefault()
function flash(){if(phase==='play'&&fire(g))fx(753,38,.21,.06,'triangle')}
function turn(){if(phase==='play'){g.turn=Math.PI;g.p.pitch=-.045}}
const actions={
 intro,go:start,home:menu,close:()=>dialog.close(),pause:()=>pause(),map:()=>pause('map'),resume,flash,turn,
 quit:()=>panel('探索をやめる？','<p>今回の探索はここで終わります。</p>'+btn('resume','探索に戻る','red')+btn('home','タイトルに戻る','link'),'pause'),
 sound(){config.sound=!config.sound;save();sounds(false)},
 settings:()=>settings(),settingsIntro:()=>settings('intro'),settingsPause:()=>settings('pause'),
 help:()=>help(),helpIntro:()=>help('intro'),helpPause:()=>help('pause')
}
for(const [i] of modes.entries())actions['mode'+i]=()=>{config.level=i;save();intro()}
for(const name of ['soundSwitch','jump','assist'])actions[name]=()=>{
 const key=name==='soundSwitch'?'sound':name
 config[key]=!config[key];save();settings(exitFrom);soundIcon()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(!b||b.disabled)return
 actions[b.dataset.do]?.()
})
dialog.addEventListener('cancel',e=>{e.preventDefault();if(exitFrom)actions[exitFrom]?.()})
document.addEventListener('keydown',e=>{
 if(phase==='pause'&&e.code==='KeyM'&&$('#floor')&&!e.repeat){resume();return}
 if(phase!=='play'||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();pause();return}
 if(e.code==='KeyM'&&!e.repeat){pause('map');return}
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code)
 if(e.code==='Space')flash()
 if(e.code==='KeyR')turn()
})
document.addEventListener('keyup',e=>keys.delete(e.code))
document.addEventListener('visibilitychange',()=>{if(document.hidden){sounds(false);if(phase==='play')pause()}})
window.addEventListener('blur',()=>{if(phase==='play')pause()})
soundIcon()
