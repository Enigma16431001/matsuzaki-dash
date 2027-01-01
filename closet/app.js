import {wardrobe,colors,swatches,themes,initial,canRemove,equip,history,randomStyle,judge,score,record,loadState} from './game.js'
import {canvas,paintKit,drawPerson,spark} from './paint.js'

const $=id=>document.getElementById(id)
const icon=(id,cls='')=>'<svg class="'+cls+'" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
const starLine=(n=0)=>'<span class="stars" aria-label="星'+n+'個">'+[0,1,2].map(i=>icon('star',i<n?'on':'')).join('')+'</span>'
const key='matsuzaki-closet-v1'
let text
try{text=localStorage.getItem(key)}catch{}
const state=loadState(text),trail=history(state.look)
const look=()=>trail.look
let kit,current,category=0,timer=0,sound,focused,storage=true
const popup=$('popup'),content=$('content')
function message(str){
 const box=popup.open?content.querySelector('.note')||add(content,'div','note'):$('toast')
 box.setAttribute('role','status')
 document.querySelectorAll('.note,#toast').forEach(el=>el.hidden=el!==box)
 box.textContent=str
 clearTimeout(timer);timer=setTimeout(()=>box.hidden=true,2300)
}
function persist(){
 state.look=look()
 try{localStorage.setItem(key,JSON.stringify(state));storage=true}
 catch{if(storage)message('このブラウザでは次回まで保存できません');storage=false}
}
function add(root,tag,cls='',html=''){
 const el=document.createElement(tag)
 el.className=cls;el.innerHTML=html;root.append(el)
 return el
}
function action(root,cls,html,handler,label){
 const b=add(root,'button',cls,html)
 if(label)b.setAttribute('aria-label',label)
 b.onclick=handler;return b
}
function effect(type='tap'){
 if(state.muted)return
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  if(!sound)sound=new Audio()
  if(sound.state==='suspended')sound.resume().catch(()=>{})
  const shutter=type==='camera',now=sound.currentTime
  if(shutter){
   const b=sound.createBuffer(1,Math.round(sound.sampleRate*.14),sound.sampleRate),data=b.getChannelData(0)
   for(let i=0;i<data.length;i++){const t=i/sound.sampleRate;data[i]=.14*(Math.random()*2-1)*(Math.exp(-t*60)+(t>.078?Math.exp(-85*(t-.078))*.8:0))}
   const s=sound.createBufferSource();s.buffer=b;s.connect(sound.destination);s.start(now);return
  }
  const osc=sound.createOscillator(),g=sound.createGain()
  osc.connect(g);g.connect(sound.destination)
  osc.frequency.setValueAtTime(type==='dice'?275:530,now)
  osc.frequency.exponentialRampToValueAtTime(type==='dice'?1400:830,now+(type==='dice'?.17:.055))
  g.gain.setValueAtTime(.045,now)
  g.gain.exponentialRampToValueAtTime(.0001,now+(type==='dice'?.24:.12))
  osc.start(now);osc.stop(now+.25)
 }catch{}
}
function audioButton(){
 $('sound').innerHTML=icon(state.muted?'mute':'audio')
 $('sound').setAttribute('aria-pressed',String(!state.muted))
}
function labelAlbum(){
 const b=$('album').querySelector('b')
 b.hidden=!state.album.length;b.textContent=state.album.length
}
function renderStage(scene=true){
 if(!kit)return
 const rect=$('stage').getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const ratio=Math.min(2,window.devicePixelRatio||1,1500/Math.max(rect.width,rect.height))
 const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio)
 const [bg,fg]=[$('scenery'),$('person')]
 if(scene||bg.width!==w||bg.height!==h){
  bg.width=w;bg.height=h
  kit.background(bg.getContext('2d'),w,h,look()[5])
 }
 fg.width=w;fg.height=h
 const c=fg.getContext('2d')
 c.imageSmoothingQuality='high'
 const portrait=$('wardrobe').offsetTop>0
 const foot=h*(portrait?.867:.86)
 const H=Math.min(w*1.045,h*(portrait?.716:.746),foot*.89)
 const x=w*.49
 drawPerson(c,current,x,foot,H)
 fg.setAttribute('aria-label','マツザキのコーデ　'+wardrobe.map(({items},k)=>items[look()[k]]).filter(Boolean).join('、'))
}
function glitter(i,instant=false){
 const dust=$('dust'),el=add(dust,'i',instant?'burst':'',icon('spark'))
 const size=instant?18+Math.random()*20:12+i%3*4
 el.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(instant?50+(i%2?1:-1)*(12+Math.random()*15):[22,76,29,67,19,83,25,66][i])+'%;top:'+(instant?(27+Math.random()*52):[39,51,66,30,72,25,20,74][i])+'%;animation-delay:'+(instant?i*.016:-i*.47)+'s'
 if(instant)setTimeout(()=>el.remove(),810)
}
function pop(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 $('model').classList.remove('pop')
 void $('model').offsetWidth
 $('model').classList.add('pop')
 for(let i=0;i<6;i++)glitter(i,true)
}
function updateTask(){
 const id=state.theme
 $('mission').hidden=id<0;$('logo').hidden=id>=0
 $('snap').querySelector('span').textContent=id<0?'撮影する':'コーデ判定'
 if(id>=0){
  const points=score(id,look())
  $('mission').setAttribute('aria-label',themes[id].name+' 星'+points+'個 ヒント')
  $('mission').innerHTML='<span class="taskName">'+themes[id].name+'</span><span class="compactTask">ヒント</span><small>'+starLine(points)+'<span>ヒント</span></small>'
 }
}
function refresh(nudge=true,changeScene=true){
 current=kit.avatar(look());renderStage(changeScene)
 if(nudge)pop()
 $('undo').disabled=!trail.back;$('redo').disabled=!trail.forward
 updateTask();drawWardrobe();persist()
}
function change(next,sfx='tap'){
 const scene=next[5]!==look()[5]
 if(trail.push(next)){effect(sfx);refresh(true,scene)}
}
function choose(k){
 category=k;effect();drawWardrobe()
}
function drawWardrobe(){
 const k=category,i=look()[k],desc=wardrobe[k]
 const dye=k===5?0:look()[k+6]
 for(const [j,b] of Array.from($('tabs').children).entries())b.setAttribute('aria-pressed',String(k===j))
 const tiles=$('items').children
 desc.items.forEach((name,j)=>{
  const b=tiles[j],sel=i===j
  b.title=name;b.setAttribute('aria-label',name)
  b.classList.toggle('photo',k===5);b.setAttribute('aria-pressed',String(sel))
  const stamp=[k,j,sel?dye:0].join('-')
  if(b.dataset.stamp!==stamp){
   b.querySelector('canvas')?.remove()
   b.prepend(kit.thumbnail(k,j,sel?dye:0))
   b.dataset.stamp=stamp
  }
 })
 $('selected').textContent=desc.items[i]??(k===3?'ぼうしなし':'手ぶら')
 $('remove').hidden=!canRemove(k)||i<0
 $('color').hidden=i<0||k===5
 for(const [j,b] of Array.from($('color').children).entries())b.setAttribute('aria-pressed',String(dye===j))
}
function initControls(){
 wardrobe.forEach(({icon:id,name},j)=>action($('tabs'),'',icon(id)+'<span>'+name+'</span>',()=>choose(j),name))
 for(let j=0;j<8;j++)action($('items'),'tile','<span class="tick">'+icon('check')+'</span>',()=>change(equip(look(),category,j)))
 colors.forEach((color,j)=>{
  const b=action($('color'),'swatch',icon('check'),()=>{
   const newer=look().slice()
   newer[6+category]=j;change(newer)
  },color)
  b.title=color
  if(j)b.style.setProperty('--swatch',swatches[j])
 })
 for(let i=0;i<8;i++)glitter(i)
 $('undo').onclick=()=>{effect();trail.move(-1);refresh()}
 $('redo').onclick=()=>{effect();trail.move(1);refresh()}
 $('remove').onclick=()=>change(equip(look(),category,-1))
 $('reset').onclick=reset
 $('random').onclick=()=>change(randomStyle(look()),'dice')
 $('sound').onclick=()=>{state.muted=!state.muted;audioButton();effect();persist()}
 $('tasks').onclick=taskList
 $('mission').onclick=()=>showTask(state.theme)
 $('album').onclick=album
 $('snap').onclick=shoot
 $('close').onclick=close
 popup.onclick=e=>{if(e.target!==popup)return
  const r=popup.getBoundingClientRect()
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>=r.right||e.clientY>=r.bottom)close()
 }
 popup.addEventListener('close',()=>{content.replaceChildren();focused?.focus({preventScroll:true})})
 window.addEventListener('keydown',e=>{
  if(popup.open||e.repeat||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return
  e.preventDefault();$(e.shiftKey?'redo':'undo').click()
 })
 audioButton();labelAlbum()
}
function dialog(title,glyph,kind=''){
 $('dialogTitle').innerHTML=icon(glyph)+title
 content.replaceChildren()
 popup.dataset.kind=kind
 if(!popup.open){focused=document.activeElement;popup.showModal()}
 popup.scrollTop=0;$('close').focus({preventScroll:true})
}
function close(){popup.close()}
function reset(){
 state.theme=-1;trail.push(initial);category=0;refresh();effect()
}
function taskList(){
 effect();dialog('お題に挑戦','trophy')
 const total=state.records.reduce((a,b)=>a+b,0)
 add(content,'p','explain',(total===themes.length*3?'全お題クリア！ おしゃれの達人！':'ヒントに合うコーデで星を集めよう！')+'　★ '+total+' / '+themes.length*3)
 const tasks=add(content,'div','taskList')
 themes.forEach((t,id)=>{
  const row=action(tasks,'mission'+(state.theme===id?' active':''),'<span>'+t.name+starLine(state.records[id])+'</span>',()=>showTask(id),t.name+'　最高 星'+state.records[id]+'個')
  row.prepend(kit.thumbnail(5,t.scene))
 })
 const bar=add(content,'div','subactions')
 action(bar,'secondary','自由に着せ替える',free)
}
function free(){
 close();state.theme=-1;updateTask();persist()
}
function showTask(id){
 effect()
 const m=themes[id],active=state.theme===id
 dialog(m.name,'trophy')
 add(content,'p','explain','3つのヒントに合うアイテムを見つけよう。色はどれでもOK！')
 const passed=judge(id,look()),hints=add(content,'div','hints')
 m.rules.forEach(([label],i)=>add(hints,'div',active&&passed[i]?'lit':'dim',icon('star')+label))
 const bar=add(content,'div','subactions')
 action(bar,'flat','お題一覧',taskList)
 action(bar,'primary',active?'着せ替えに戻る':'挑戦する',()=>{
  close()
  if(active)return
  state.theme=id;category=0
  const next=look().slice()
  next[5]=m.scene
  trail.push(next);refresh();effect('dice')
 })
 action(add(content,'div','subactions'),'secondary','自由に着せ替える',free)
}
function shoot(){
 effect('camera')
 $('flash').classList.add('fire')
 setTimeout(()=>$('flash').classList.remove('fire'),360)
 const pic={look:look().slice(),time:Date.now(),theme:state.theme}
 if(state.theme>=0){
  state.records=record(state.records,state.theme,look())
  persist()
 }
 showPhoto(pic,false)
}

function portrait(pic,w=960){
 const panel=canvas(w,w*1.25),c=panel.getContext('2d')
 const scale=w/960
 c.scale(scale,scale);c.imageSmoothingQuality='high'
 c.fillStyle='#fff9ef';c.fillRect(0,0,960,1200)
 c.save()
 c.translate(30,30)
 c.beginPath();c.rect(0,0,900,1010);c.clip()
 kit.background(c,900,1010,pic.look[5])
 const figure=kit.avatar(pic.look)
 drawPerson(c,figure,450,913,766,true)
 for(const [x,y,r] of [[188,415,22],[719,260,15],[752,280,8],[155,717,23],[219,792,12],[680,760,19],[181,444,9]]){
  spark(c,x,y,r,'#fffddf')
 }
 c.drawImage($('logo'),17,12,284,145)
 c.restore()
 c.fillStyle='#3c2654';c.font='900 45px sans-serif'
 c.textBaseline='middle';c.fillText(pic.theme>=0?themes[pic.theme].name:wardrobe[5].items[pic.look[5]],52,1115,513)
 const date=new Date(pic.time)
 c.font='bold 34px sans-serif';c.fillStyle='#8b6898';c.textAlign='right'
 c.fillText([date.getFullYear(),date.getMonth()+1,date.getDate()].map(t=>String(t).padStart(2,'0')).join('.'),903,1114)
 for(const [x,y,r] of [[641,1112,23],[666,1091,10]])spark(c,x,y,r,'#ff81a7')
 return panel
}
const savedMatch=pic=>state.album.find(item=>item.theme===pic.theme&&item.look.every((v,i)=>pic.look[i]===v))
function showPhoto(pic,fromAlbum){
 const goal=pic.theme>=0
 dialog(fromAlbum?'アルバム':goal?'コーデ判定':'コーデ完成！',fromAlbum?'book':goal?'trophy':'camera','photo')
 const view=add(content,'div','photoCard')
 const image=portrait(pic)
 image.setAttribute('role','img')
 image.setAttribute('aria-label','マツザキのコーデ写真')
 view.append(image)
 const points=score(pic.theme,pic.look)
 if(goal){
  const title=points===3&&state.records.every(r=>r===3)?'全お題クリア！':['ヒントを見てみよう！','まずは星1つ！','あと1つで満点！','お題クリア！'][points]
  add(content,'div','rating',starLine(points)+'<b>'+title+'</b>')
 }
 const row=add(content,'div','subactions')
 if(!fromAlbum){
  const b=action(row,'primary',icon('heart')+'アルバムに残す',()=>{
   if(state.album.length>=50){message('アルバムは50枚までです。空きを作ってください。');return}
   state.album.unshift(pic)
   persist();labelAlbum();saved()
   message(storage?'アルバムに残しました':'今回はこの画面だけで保存されます')
  })
  function saved(){b.innerHTML=icon('check')+'保存済み';b.className='flat saved';b.disabled=true}
  if(savedMatch(pic))saved()
 }else action(row,'primary',icon('hanger')+'この服に着替える',()=>{
  trail.push(pic.look);state.theme=pic.theme;category=0;close();refresh();effect()
 })
 const filename='matsuzaki-'+pic.time+'.png'
 let blob=null
 image.toBlob(value=>{blob=value},'image/png')
 function download(){
  const a=document.createElement('a')
  a.download=filename;a.href=blob?URL.createObjectURL(blob):image.toDataURL('image/png')
  document.body.append(a);a.click();a.remove()
  if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),45000)
 }
 action(row,'flat',icon('download')+'画像保存',download)
 const tools=add(content,'div','subactions')
 if(navigator.share&&navigator.canShare)action(tools,'secondary',icon('share')+'共有',async()=>{
  try{
   if(!blob){message('画像の準備中です');return}
   const files=[new File([blob],filename,{type:'image/png'})]
   if(navigator.canShare({files}))await navigator.share({files,title:'マツザキの着せ替え'})
   else message('「画像保存」から保存して共有できます')
  }catch(e){if(e.name!=='AbortError')message('「画像保存」から保存して共有できます')}
 })
 if(fromAlbum){
  action(tools,'secondary','一覧に戻る',album)
  action(tools,'secondary',icon('trash')+'削除',()=>confirmDelete(pic))
 }else if(goal){
  action(tools,'secondary',icon('trophy')+(points===3?'次のお題':'ヒントを見る'),points===3?taskList:()=>showTask(pic.theme))
  action(tools,'secondary','着せ替えに戻る',close)
 }else action(tools,'secondary','着せ替えに戻る',close)
}
function album(){
 effect();dialog('アルバム','book')
 if(!state.album.length){
  add(content,'div','empty',icon('book')+'<p>お気に入りの一枚を残そう！<br>撮影後に「アルバムに残す」をタップ。</p>')
  action(add(content,'div','subactions'),'primary','着せ替えに戻る',close)
 }else{
  add(content,'p','explain','このブラウザに保存したコーデ　'+state.album.length+' / 50 枚')
  const grid=add(content,'div','albumGrid')
  let i=0
  const paint=()=>{
   if(!grid.isConnected||i>=state.album.length)return
   const pic=state.album[i++]
   const b=action(grid,'','',()=>showPhoto(pic,true),'写真'+i+'　'+wardrobe[0].items[pic.look[0]])
   b.append( portrait(pic,208) )
   requestAnimationFrame(paint)
  }
  paint()
 }
 action(add(content,'div','subactions'),'secondary',icon('reset')+'初期コーデに戻す',()=>{close();reset()})
}
function confirmDelete(pic){
 dialog('写真を削除','trash')
 add(content,'p','','この写真をアルバムから削除しますか？　端末にダウンロードした画像は残ります。')
 const row=add(content,'div','subactions')
 action(row,'flat','キャンセル',()=>showPhoto(pic,true))
 action(row,'danger','削除する',()=>{state.album=state.album.filter(p=>p!==pic);persist();labelAlbum();album()})
}
async function start(){
 const art={}
 try{
  await Promise.all(['shoes','accessories','wardrobe','scenes'].map(async name=>{
   const image=new Image()
   image.src=name+'.webp'
   await image.decode();art[name]=image
  }))
  await $('logo').decode()
  kit=paintKit(art)
  initControls();refresh(false)
  const resize=new ResizeObserver(()=>renderStage())
  resize.observe($('stage'))
  $('loading').hidden=true;$('game').inert=false
 }catch(e){
  console.error(e)
  $('loading').querySelector('p').textContent='画像を読み込めませんでした'
  action($('loading').firstElementChild,'flat','再読み込み',()=>location.reload())
 }
}
start()
