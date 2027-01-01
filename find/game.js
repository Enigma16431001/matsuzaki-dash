import {worlds} from './worlds.js'
import {format,pad,clamp,board,sprite,toScreen,fromScreen,freshCamera,cameraAt,hit,maxZoom,dayKey,penalty} from './puzzle.js'

const $=q=>document.querySelector(q)
const $id=q=>document.getElementById(q)
const icon=name=>`<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><use href="#${name}"/></svg>`
const button=(action,label,symbol,css='')=>`<button class="${css}" data-do="${action}">${symbol?icon(symbol):''}${label}</button>`
const avatar=id=>`<div class="avatar" style="${modelStyle(id)}"></div>`
const blast=label=>`<h3 class="blast">${icon('star')}${label}${icon('star')}</h3>`
const modal=$('#sheet'),picture=$('#picture'),canvas=$('#painting'),watch=$('#timer')
const notice=$('#notice'),miss=$('#miss'),spot=$('#spot'),ring=$('#ring')
const song=$('#song'),zoomLabel=$('#scale'),foundPanel=$('#foundPanel')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const read=(key,fallback=0)=>{try{return JSON.parse(localStorage.getItem('mz.search.'+key))??fallback}catch{return fallback}}
const write=(key,value)=>{try{localStorage.setItem('mz.search.'+key,JSON.stringify(value))}catch{}}
const loaded=new Map()
const pointers=new Map()
const shared=new URL(location.href).searchParams.get('play')
let sharedSeed=/^[1-9]\d{0,9}$/.test(shared)&&+shared<2**32?+shared:null
let mode='normal',phase='home',seed=0,index=0,puzzle,cam=freshCamera(),scores=[]
let elapsed=0,since=0,errors=0,hints=0,activeHint=0,audio,enabled=!!read('sound',true)
let anim,clock,hideMessage,hideMiss,generation=0,drag
const free=()=>mode==='free'
const total=()=>scores.reduce((sum,row)=>sum+row.ms,0)
const bestKey=()=>mode==='daily'?'daily.'+seed:mode==='shared'?'challenge.'+seed:'best'
const runName=()=>mode==='daily'?Number(String(seed).slice(4,6))+'月'+Number(String(seed).slice(6))+'日の挑戦':mode==='shared'?'友達の挑戦':'タイムアタック'
const roll=()=>1+Math.floor(Math.random()*4294967295)
for(const node of document.querySelectorAll('[data-icon]'))node.insertAdjacentHTML('afterbegin',icon(node.dataset.icon))
if(matchMedia('(pointer:fine)').matches)$('.tip').textContent='ホイールで拡大・ドラッグで移動'
song.volume=.28

function soundButton(){
  document.querySelectorAll('[data-do=sound]').forEach(b=>{
    b.innerHTML=icon(enabled?'volume':'muted')+(b.classList.contains('round')?'':'音 '+(enabled?'オン':'オフ'))
    b.setAttribute('aria-label',enabled?'音をオフにする':'音をオンにする')
    b.setAttribute('aria-pressed',String(enabled))
  })
}
function playMusic(){
  if(!enabled||document.hidden)return
  try{
    if(!audio&&window.AudioContext)audio=new AudioContext()
    if(audio?.state==='suspended')audio.resume().catch(()=>{})
    if(song.paused)song.play().catch(()=>{})
  }catch{}
}
function pop(high=true){
  if(!audio||!enabled||audio.state!=='running')return
  const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
  o.type='sine'
  o.frequency.setValueAtTime(high?560:194,now)
  o.frequency.exponentialRampToValueAtTime(high?1180:90,now+.095)
  g.gain.setValueAtTime(.001,now)
  g.gain.exponentialRampToValueAtTime(.09,now+.01)
  g.gain.exponentialRampToValueAtTime(.001,now+.19)
  o.connect(g).connect(audio.destination)
  o.start(now);o.stop(now+.2)
}
function view(name){
  for(const page of document.querySelectorAll('main>section'))page.hidden=page.id!==name
}
function dialog(title,contents,close='close'){
  modal.innerHTML=`<div class="panel">${close?`<button class="round" data-do="${close}" aria-label="閉じる">${icon('exit')}</button>`:''}
   <h3 id="heading">${title}</h3>${contents}</div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  soundButton()
}
function closeDialog(){
  if(modal.open)modal.close()
  modal.innerHTML=''
}
function home(clear=false){
  ++generation
  stopMoving()
  clearInterval(clock)
  phase='home'
  closeDialog()
  if(clear&&sharedSeed){
    sharedSeed=null
    try{history.replaceState(null,'',location.pathname)}catch{}
  }
  const best=read(sharedSeed?'challenge.'+sharedSeed:'best')
  const record=$('#record')
  record.hidden=!best
  record.innerHTML=icon('star')+'自己ベスト '+format(best)
  $('#startLabel').textContent=sharedSeed?'同じ絵で挑戦':'スタート'
  view('homeScreen')
  soundButton()
  song.pause()
}
function help(){
  dialog('遊び方',`<div class="how">${avatar(0)}<div><strong>マツザキはどこだ？</strong>
  <p>白いマスクにオレンジの肩ひも、銀のバッグ。お手本と同じポーズの人をタップ！</p></div></div>
  <div class="rules">
  <p>${icon('search')}2本指か＋で拡大。絵をドラッグして移動。倍率を押すと全体に戻るよ。</p>
  <p>${icon('clock')}全6ステージの合計タイムで勝負！ お手つきは1回につき＋3秒。</p>
  <p>${icon('bulb')}ヒントは＋10秒で範囲を表示。「答えを見る」で居場所もわかるよ。追加のペナルティはなし！</p>
  <p>${icon('calendar')}今日の挑戦はみんな同じ配置。毎日0時に入れ替わるよ。</p></div>
  ${button('close','わかった！','yes','gold action')}`)
}
function select(){
  dialog('フリー探索',`<p class="note">タイムを気にせず、好きな場所で探そう！</p>
  <div class="grid">${worlds.map((m,i)=>`<button data-do="free" data-index="${i}"><img src="${m.id}.webp" alt=""><b>${pad(i+1)}</b>${read('done.'+i)?icon('star'):''}${m.title}</button>`).join('')}</div>`)
}
function daily(){
  const today=Number(dayKey()),best=read('daily.'+today)
  dialog('今日の挑戦',`${avatar(2)}
   <p>${Math.floor(today/100)%100}月${today%100}日の問題はみんな同じ！<br>6つの街をめぐって、友達とタイム勝負。</p>
   <p class="note">${best?'今日のベスト '+format(best):'日本時間の午前0時に更新'}</p>
   ${button('dailyGo','挑戦する','calendar','gold action')}`)
}
function getImage(name){
  if(!loaded.has(name)){
    const img=new Image()
    const p=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img)
      img.onerror=()=>{loaded.delete(name);reject(new Error(name))}
    })
    loaded.set(name,p)
    img.src=name+'.webp'
  }
  return loaded.get(name)
}
function modelStyle(id){
  const {tile,flip}=sprite(id)
  return `background-position:${tile%6*20}% ${Math.floor(tile/6)*20}%;transform:scaleX(${flip?-1:1})`
}
function paint(bg,atlas){
  const c=canvas.getContext('2d',{alpha:false})
  const s=canvas.width/1000
  c.setTransform(s,0,0,s,0,0)
  c.imageSmoothingQuality='high'
  c.drawImage(bg,0,0,1000,1000)
  const size=puzzle.map.size
  for(const {x,y,id} of puzzle.people){
    const {tile,flip}=sprite(id)
    c.save()
    c.translate(x,y)
    c.scale(flip?-1:1,1)
    c.fillStyle='rgba(18,30,51,.20)'
    c.beginPath();c.ellipse(0,.44*size,.32*size,.065*size,-.05,0,Math.PI*2);c.fill()
    c.drawImage(atlas,tile%6*192,Math.floor(tile/6)*192,192,192,-size/2,-size/2,size,size)
    c.restore()
  }
}
function start(type,initial=0){
  seed=type==='daily'?Number(dayKey()):type==='shared'?sharedSeed:roll()
  mode=type
  scores=[]
  playMusic()
  loadStage(initial)
}
async function loadStage(n){
  const token=++generation
  $('#fireworks').replaceChildren()
  index=n
  phase='loading'
  stopMoving()
  clearInterval(clock)
  clearTimeout(hideMessage);clearTimeout(hideMiss)
  spot.hidden=miss.hidden=notice.hidden=ring.hidden=true
  const wait=setTimeout(()=>token===generation&&dialog('探索の準備中…',`<div class="loading" style="display:grid">${avatar(1)}</div><p>${worlds[n].title}</p>`,'home'),180)
  try{
    const [bg,atlas]=await Promise.all([getImage(worlds[n].id),getImage('people')])
    if(token!==generation)return
    puzzle=board(seed,n)
    paint(bg,atlas)
  }catch(e){
    if(token===generation)dialog('絵を読み込めませんでした',`<p>通信状況を確認して、もう一度お試しください。</p>${button('reload','読み込み直す','retry','gold action')}`,'home')
    return
  }finally{clearTimeout(wait)}
  closeDialog()
  elapsed=errors=hints=activeHint=0
  foundPanel.hidden=true
  $('.detective').hidden=false
  $('[data-do=pause]').disabled=false
  $('#stageTitle').textContent=puzzle.map.title
  $('#stageNo').textContent=(mode==='daily'?'今日の挑戦':free()?'フリー':'STAGE')+' '+pad(index+1)+(free()?'':' / 06')
  watch.textContent=free()?'練習中':format(total())
  watch.classList.toggle('free',free())
  $('#model').style.cssText=modelStyle(puzzle.target.id)
  $('#hintText').innerHTML='ヒント'+(free()?'':'<small>+10秒</small>')
  view('playScreen')
  setCam(freshCamera())
  requestAnimationFrame(()=>{
    if(token!==generation)return
    beginClock()
    if(document.hidden)pause()
    if(!free()&&worlds[n+1])getImage(worlds[n+1].id).catch(()=>{})
  })
}
function beginClock(){
  phase='playing'
  since=performance.now()
  clearInterval(clock)
  if(!free())clock=setInterval(()=>{watch.textContent=format(total()+elapsed+performance.now()-since)},60)
}
function holdClock(){
  clearInterval(clock)
  elapsed+=performance.now()-since
  if(!free())watch.textContent=format(total()+elapsed)
}
function pause(){
  if(phase!=='playing')return
  holdClock()
  phase='paused'
  song.pause()
  stopMoving()
  pauseMenu()
}
function pauseMenu(){
  dialog('ひとやすみ',`${avatar(4)}<p>${puzzle.map.title}　${free()?'フリー探索':watch.textContent}</p>
    ${button('resume','続きから','arrow','gold action')}
    <div class="two">${button('sound','音','volume')}${button('quit','タイトル','home')}</div>`,'resume')
}
function resume(){
  if(phase!=='paused')return
  closeDialog()
  playMusic()
  beginClock()
}
function showMessage(text,delay=1200){
  clearTimeout(hideMessage)
  notice.textContent=text
  notice.hidden=false
  hideMessage=setTimeout(()=>{notice.hidden=true},delay)
}
function position(node,x,y,radius){
  const [u,v]=toScreen(cam,x,y)
  node.style.left=(100*u)+'%'
  node.style.top=(100*v)+'%'
  if(radius)node.style.width=node.style.height=radius*cam.z*.2+'%'
}
function setCam(next){
  cam=next
  canvas.style.transform=`translate(${cam.x*100}%,${cam.y*100}%) scale(${cam.z})`
  zoomLabel.textContent=Math.round(cam.z*100)+'%'
  $('[data-do=out]').disabled=cam.z<=1.001
  $('[data-do=in]').disabled=cam.z>=maxZoom-.001
  if(!spot.hidden){
    if(activeHint===1)position(spot,...puzzle.hint,136)
    else position(spot,puzzle.target.x,puzzle.target.y,puzzle.map.size*.68)
  }
  if(!ring.hidden)position(ring,puzzle.target.x,puzzle.target.y,puzzle.map.size*.65)
}
function slideTo(dest,duration=250){
  cancelAnimationFrame(anim)
  miss.hidden=true
  if(reduced.matches){setCam(dest);return}
  const init=cam,start=performance.now()
  function move(now){
    const q=1-(1-clamp((now-start)/duration,0,1))**3
    const lerp=k=>init[k]+(dest[k]-init[k])*q
    setCam({x:lerp('x'),y:lerp('y'),z:lerp('z')})
    if(q<1)anim=requestAnimationFrame(move)
    else setCam(dest)
  }
  anim=requestAnimationFrame(move)
}
function stopMoving(){
  cancelAnimationFrame(anim)
  pointers.clear()
  drag=null
  picture.classList.remove('dragging')
}
function zoom(factor,center=[.5,.5]){
  if(phase!=='playing')return
  stopMoving()
  slideTo(cameraAt(cam.z*factor,fromScreen(cam,...center),center),185)
}
function hint(){
  if(phase!=='playing')return
  stopMoving()
  if(!hints&&!free())elapsed+=penalty.hint
  hints++
  activeHint=Math.min(2,hints)
  notice.hidden=true
  spot.hidden=false
  const approximate=activeHint===1
  const xy=approximate?puzzle.hint:[puzzle.target.x,puzzle.target.y]
  $('#hintText').textContent=approximate?'答えを見る':'もう一度'
  slideTo(cameraAt(approximate?2.1:4.8,xy))
  showMessage(approximate?(free()?'このあたりにいるよ！':'このあたりにいるよ！ ＋10秒'):'丸の中をタップ！',1350)
}
function locate(e){
  const box=picture.getBoundingClientRect()
  return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height]
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function gesture(){
  const [p,q]=pointers.values()
  return q?{center:[(p[0]+q[0])/2,(p[1]+q[1])/2],dist:Math.max(.02,distance(p,q))}:{center:p,dist:1}
}
function anchor(moved){
  const {center,dist}=gesture()
  drag={center,dist,moved,level:cam.z,world:fromScreen(cam,...center)}
}
picture.addEventListener('pointerdown',e=>{
  if(phase!=='playing'||e.button!==0)return
  cancelAnimationFrame(anim)
  picture.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,locate(e))
  anchor(pointers.size>1)
})
picture.addEventListener('pointermove',e=>{
  if(phase!=='playing'||!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,locate(e))
  const {center,dist}=gesture()
  if(!drag.moved&&distance(center,drag.center)*picture.clientWidth<7)return
  drag.moved=true
  picture.classList.add('dragging')
  miss.hidden=true
  setCam(cameraAt(drag.level*dist/drag.dist,drag.world,center))
})
function release(e){
  if(!pointers.has(e.pointerId))return
  const position=locate(e)
  const tap=phase==='playing'&&e.type==='pointerup'&&!drag.moved&&pointers.size===1&&
    distance(position,drag.center)*picture.clientWidth<7&&position.every(v=>v>=0&&v<=1)
  pointers.delete(e.pointerId)
  if(pointers.size)anchor(true)
  else stopMoving()
  if(tap)guess(...position)
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])picture.addEventListener(event,release)
picture.addEventListener('contextmenu',e=>e.preventDefault())
picture.addEventListener('wheel',e=>{
  if(phase!=='playing')return
  e.preventDefault()
  stopMoving()
  const center=locate(e)
  const delta=e.deltaY*(e.deltaMode?18:1)
  miss.hidden=true
  setCam(cameraAt(cam.z*Math.exp(-clamp(delta,-240,240)*.0034),fromScreen(cam,...center),center))
},{passive:false})

function guess(u,v){
  if(hit(puzzle,cam,picture.clientWidth,u,v)){
    finish()
    return
  }
  errors++
  if(!free())elapsed+=penalty.miss
  pop(false)
  clearTimeout(hideMiss)
  miss.hidden=false
  miss.style.left=clamp(100*u,6,94)+'%'
  miss.style.top=clamp(100*v,11,94)+'%'
  miss.querySelector('b').textContent=free()?'':'＋3秒'
  hideMiss=setTimeout(()=>{miss.hidden=true},600)
  if(errors===3&&!hints)showMessage('困ったらヒントを使ってね')
}
function celebrate(count=23){
  if(reduced.matches)return
  const fireworks=$('#fireworks')
  fireworks.replaceChildren()
  const colors=['#ffe62d','#ff524f','#4ce9ea','#ff8cd3','#faffff','#65de7c']
  for(let i=0;i<count;i++){
    const piece=document.createElement('i')
    piece.style.cssText=`left:${Math.random()*106-6}%;background:${colors[i%6]};animation-delay:${Math.random()*.48}s;animation-duration:${1.1+Math.random()*.85}s`
    piece.onanimationend=()=>piece.remove()
    fireworks.append(piece)
  }
}
function finish(){
  holdClock()
  phase='found'
  stopMoving()
  pop()
  if(navigator.vibrate)navigator.vibrate(28)
  scores.push({ms:Math.floor(elapsed/100)*100,errors,hints:Math.min(1,hints)})
  write('done.'+index,1)
  notice.hidden=miss.hidden=spot.hidden=true
  ring.hidden=false
  const {x,y}=puzzle.target
  setCam(cam)
  slideTo(cameraAt(218/puzzle.map.size,[x,y]),460)
  if(!free())watch.textContent=format(total())
  $('.detective').hidden=true
  $('[data-do=pause]').disabled=true
  foundPanel.hidden=false
  const next=index===worlds.length-1?'結果を見る':'次のステージ'
  const line=free()?'お手つき '+errors+'回　ヒント '+(hints?'あり':'なし'):'このステージ　'+format(elapsed)
  const detail=errors===0&&!hints?'お手つきなしの一発正解！':free()?'また別の場所に隠れるよ！':'お手つき '+errors+'回　ヒント '+(hints?'あり':'なし')
  foundPanel.innerHTML=`<div class="foundCard">${blast('マツザキ発見！')}<p>${line}</p><div class="summary">${detail}</div></div>
    ${free()?`<div class="two">${button('again','もう一度','retry','gold')}${button('select','場所を選ぶ','map')}</div>
      ${button('home','タイトルへ','home','backBtn')}`:button('next',next,'arrow','gold action')}`
  celebrate()
}
function results(){
  phase='results'
  const ms=total(),best=read(bestKey()),isNew=!best||ms<best
  if(isNew)write(bestKey(),ms)
  const perfect=scores.filter(s=>s.errors+s.hints===0).length
  const grade=perfect===6?'伝説の名探偵':perfect>=4?'凄腕探偵':perfect>=2?'街の探偵':'見習い探偵'
  const caption=isNew?'自己ベスト！':'ベスト '+format(best)
  $('#results').innerHTML=`<article class="story">
    <div class="ribbon">${runName()}　全6ステージ</div>
    ${blast('ぜんぶ発見！')}
    <header>${avatar(2)}<div><p>${caption}</p><div class="bigTime">${format(ms)}</div><p>${grade}　満点 ${perfect} / 6</p></div></header>
    <ol>${scores.map((s,i)=>`<li>${icon(s.errors+s.hints?'yes':'star')}${worlds[i].title}<b>${format(s.ms)}</b></li>`).join('')}</ol>
    <p class="note">星はヒントもお手つきもなしで獲得！</p>
    ${button('share','友達に挑戦する','share','gold action')}
    <div class="two">${button('retry',mode==='normal'?'新しい問題':'再挑戦','retry')}${button('home','タイトル','home')}</div>
    </article>`
  view('results')
  $('#results').scrollTop=0
  celebrate(64)
}
async function share(){
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('play',String(seed))
  const title='マツザキを探せ！'
  const stars=scores.filter(s=>!s.errors&&!s.hints).length
  const text=`${title}　全6ステージで ${format(total())}（★${stars}/6）\n同じ絵でタイム勝負しよう！`
  if(navigator.share){
    try{await navigator.share({title,text,url:url.href});return}
    catch(e){if(e.name==='AbortError')return}
  }
  if(phase!=='results')return
  const body=text+'\n'+url.href
  let copied=false
  try{await navigator.clipboard.writeText(body);copied=true}catch{}
  if(phase!=='results')return
  dialog(copied?'コピー完了！':'友達に挑戦',`<p>あなたの記録と、同じ問題で遊べるリンクです。<br>友達に送ってみよう！</p>
    <textarea readonly rows="6" aria-label="シェアする記録とリンク"></textarea>${button('close','閉じる','yes','action gold')}`)
  const field=modal.querySelector('textarea')
  field.value=body
  if(!copied){field.focus();field.select()}
}
function toggle(){
  enabled=!enabled
  write('sound',enabled)
  soundButton()
  if(!enabled)song.pause()
  else if(phase!=='paused')playMusic()
}
const actions={
  help,select,daily,sound:toggle,close:closeDialog,pause,resume,
  start:()=>start(sharedSeed?'shared':'normal'),
  dailyGo:()=>start('daily'),
  free:b=>start('free',Number(b.dataset.index)),
  again:()=>start('free',index),
  reload:()=>loadStage(index),
  home:()=>home(true),
  retry:()=>start(mode),
  in:()=>zoom(1.6),out:()=>zoom(1/1.6),reset:()=>zoom(0),
  hint,share,
  quit:()=>dialog('探索をやめる？',`<p>今回の探索はここで終了します。</p>${button('resume','続きから','arrow','gold action')}${button('home','タイトルへ戻る','home')}`,'resume'),
  next:()=>{
    if(phase!=='found')return
    if(index+1<worlds.length)loadStage(index+1)
    else results()
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]')
  if(!b||b.disabled||b.closest('[hidden]'))return
  const action=b.dataset.do
  if(action!=='sound'&&action!=='hint')pop()
  actions[action]?.(b)
})
modal.addEventListener('cancel',e=>{
  e.preventDefault()
  if(phase==='paused')resume()
  else if(phase==='loading')home()
  else closeDialog()
})
document.addEventListener('keydown',e=>{
  if(modal.open||e.altKey||e.metaKey||e.ctrlKey)return
  const key=e.key.toLowerCase()
  if(phase==='playing'){
    const map={'p':'pause','escape':'pause','+':'in','=':'in','-':'out','0':'reset','h':'hint'}
    if(Object.hasOwn(map,key)){e.preventDefault();actions[map[key]]()}
  }
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();song.pause()}
  else if(['playing','found','results'].includes(phase))playMusic()
})
window.addEventListener('pagehide',()=>{pause();song.pause()})
window.addEventListener('resize',()=>{if(phase==='playing')stopMoving()})
home()
getImage('people').catch(()=>{})
getImage(worlds[0].id).catch(()=>{})
