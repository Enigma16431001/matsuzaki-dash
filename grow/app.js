import {traits,colors,forms,plan,today,pick,hint,evolve} from './game.js'
const $=q=>document.querySelector(q)
const dialog=$('#sheet'),song=$('#sound'),storeKey='mz.grow.1'
const icons={
  leaf:'<path fill="#a3e65b" d="M12 21V12Q12 3 22 3Q22 13 12 13M12 17Q2 17 2 8Q12 8 12 17Z"/>',
  album:'<rect x="4" y="2" width="16" height="20" rx="2" fill="#ffbe55"/><path d="M7 3v18M11 8h5m-5 4h4M2 6h3m-3 6h3m-3 6h3"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  sound:'<path d="M3 10h4l5-5v14l-5-5H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  mute:'<path d="M2 10h4l5-5v14l-5-5H2Z" fill="currentColor"/><path d="m15 9 6 6m-6 0 6-6"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  swap:'<path d="M3 9q1-8 12-5l5 3M21 15q-1 8-12 5l-5-3M20 2v6h-6M4 22v-6h6"/>',
  share:'<path d="M4 10H2v11h20V10h-2M12 16V2M7 7l5-5 5 5"/>',
  arrow:'<path d="m9 5 7 7-7 7" stroke-width="4"/>'
}
const svg=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`
const btn=(a,label,cls='',data='')=>`<button data-action="${a}" class="${cls}" data-n="${data}">${label}</button>`
const pose=(i,extra='')=>`<i class="sprite ${extra}" style="background-image:url(suit${Math.floor(i/12)}.webp);background-position:${i%4*100/3}% ${Math.floor(i%12/4)*50}%"></i>`
const sticker=(f,extra)=>pose(f.a*12+f.b,extra)
const number=f=>'No. '+String(f.id+1).padStart(2,'0')
const stars=f=>`<div class="rating" aria-label="レア度${f.rarity}">${'★'.repeat(f.rarity)}</div>`
let state={seen:{},run:null,sound:true,goal:null},mode='home',page=0,busy=false,source='book',lastId,ctx
try{Object.assign(state,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(state))}catch{}}
function music(){
  if(!state.sound||document.hidden){song.pause();return}
  song.volume=.32
  if(song.paused)song.play().catch(()=>{})
  try{if(!ctx&&window.AudioContext)ctx=new AudioContext();if(ctx?.state==='suspended')ctx.resume().catch(()=>{})}catch{}
}
function blip(f=500){
  if(!ctx||!state.sound)return
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.6,t+.12)
  g.gain.value=.06;g.gain.exponentialRampToValueAtTime(.001,t+.17)
  o.connect(g).connect(ctx.destination);o.start();o.stop(t+.18)
}
function audioButton(){
 for(const b of document.querySelectorAll('[data-action=sound]')){
   const label=state.sound?'音をオフにする':'音をオンにする'
   b.setAttribute('aria-label',label)
   b.innerHTML=svg(state.sound?'sound':'mute')+(b.closest('dialog')?label:'')
 }
}
function view(id){
 mode=id
 for(const el of document.querySelectorAll('main'))el.hidden=el.id!==mode
 dialog.close()
}
function home(){
 view('home')
 $('[data-action=start]').classList.toggle('continue',!!state.run)
 $('[data-action=start]').innerHTML=svg('leaf')+(state.run?'続きから　'+(state.run.log.length+1)+'日目':'育成スタート')+svg('arrow')
 $('.collection').innerHTML=svg('album')+'進化図鑑 <span>'+Object.keys(state.seen).length+' / 50</span>'
 audioButton()
}
function panel(heading,body,back='close'){
 dialog.innerHTML=`<section class="panel"><div class="bar"><h2>${heading}</h2><button aria-label="閉じる" data-action="${back}">${svg('close')}</button></div>${body}</section>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;audioButton()
}
function help(back='close'){
 panel('育て方',`<div class="manual">${pose(10)}<p>毎日、3つの行動から1つを選ぼう。対応する能力が1伸びるよ。<b>30日目の能力の組み合わせ</b>で、50種類のどれかに進化！</p></div>
 <div class="paper">5日ごとに特別な出来事が起こるよ。選択肢の入れ替えは30日間で5回まで。<br><br>同じ値なら、最後に伸ばした能力が上位になるよ。進化図鑑から気になる姿を目標にしよう。<br><br>続きはこのブラウザに自動保存。アプリを閉じている間は日数が進まないよ。</div>
 ${btn(back,'わかった！','primary') }`,back)
}
function menu(){
 panel('ひとやすみ',`${pose(23,'small')}${btn('close','育成に戻る','primary')}${btn('rules','育て方')}${btn('sound','音')}${btn('home','タイトルに戻る')}${btn('ask','最初からやり直す','text')}`)
}
function stats(s){
 return s.map((v,i)=>`<div style="--c:${colors[i]};--percent:${v/18*100}%"><small>${traits[i]}</small><strong>${v}</strong><em></em></div>`).join('')
}
function render(){
 const p=state.run
 const d=p.log.length
 const {choices,event}=today(p)
 $('#today').textContent=(d+1)+'日目'
 $('#track div').style.width=((d+1)/30*100)+'%'
 $('#mat').innerHTML=pose(p.pose)
 $('.dialogue').textContent=p.quote
 $('#stats').innerHTML=stats(p.stats)
 $('#event').textContent=event?event[0]:'今日は何をする？'
 $('#event').classList.toggle('special',!!event)
 const swap=$('[data-action=swap]')
 swap.disabled=p.swapped||!p.skip
 swap.innerHTML=svg('swap')+(p.swapped?'交換済み':'入れ替え '+p.skip)
 const goal=$('#goal')
 goal.hidden=state.goal===null
 if(!goal.hidden)goal.textContent='目標 '+number(forms[state.goal])
 $('#actions').innerHTML=choices.map(({a,title})=>`<button data-action="pick" data-n="${a}" style="--c:${colors[a]}">${pose([11,22,34,46,58][a])}<b>${title}</b><span>${traits[a]} ＋1</span></button>`).join('')
}
function start(){
 if(!state.run||state.run.log.length>=30)state.run=plan()
 save();view('game');render()
}
function choose(n){
 if(busy||mode!=='game'||!state.run||!pick(state.run,n))return
 busy=true
 const p=state.run
 blip(460+n*60)
 if(p.log.length===30){
  const id=evolve(p.stats,p.log)
  state.seen[id]=(state.seen[id]||0)+1
  state.run=null
  if(state.goal===id)state.goal=null
  lastId=id;save()
  $('#mat').innerHTML=pose(p.pose,'glow')
  $('.dialogue').textContent=p.quote
  $('#stats').innerHTML=stats(p.stats)
  $('#actions').innerHTML='<strong class="now">マツザキが進化中…</strong>'
  setTimeout(()=>{busy=false;result(forms[id],p)},900)
 }else{
  save();render()
  const f=$('#stats').children[n];f.classList.add('up')
  $('#mat').classList.remove('bounce');void $('#mat').offsetWidth;$('#mat').classList.add('bounce')
  setTimeout(()=>{busy=false},190)
 }
}
function result(f,p){
 view('end');blip(945)
 $('#end').innerHTML=`<section class="result"><div class="badge">${state.seen[f.id]===1?'新発見！':'進化成功！'}　${number(f)}</div>
  <div class="halo">${sticker(f)}</div><div>${stars(f)}<h2>${f.name}</h2></div>
  <p>${f.tale}</p><div class="bars">${stats(p.stats)}</div>
  ${btn('start',svg('leaf')+'もう一度育てる','primary')}
  <div class="two">${btn('album',svg('album')+'図鑑')}${btn('share',svg('share')+'シェア')}</div>
  ${btn('home','タイトルに戻る','text')}</section>`
 $('#end').scrollTop=0;page=f.a
}
function album(){
 const got=Object.keys(state.seen).length
 const group=forms.slice(page*10,page*10+10)
 panel('進化図鑑 <small>'+got+' / 50</small>',`<div class="tabs">${traits.map((a,i)=>btn('tab',a,i===page?'on':'',i)).join('')}</div>
 <div class="grid">${group.map(f=>btn('detail',`<small>${number(f)}</small>${sticker(f,state.seen[f.id]?'':'locked')}${stars(f)}<span>${state.seen[f.id]?f.name.replace('マツザキ',''):'？？？'}</span>`,state.goal===f.id?'target':'',f.id)).join('')}</div>
 <p>${got===50?'図鑑完成！ 君は伝説の育成マスター！':'タップして進化のヒントを見よう。'}</p>`)
}
function detail(id,from){
 source=from
 const f=forms[id],known=state.seen[id],back=source==='album'?'album':'close'
 const h=hint(f)
 panel(number(f),`<div class="entry">${sticker(f,known?'':'locked')}${stars(f)}<h2>${known?f.name:'？？？マツザキ'}</h2>
  ${known?'<p>'+f.tale+'</p>':''}</div><div class="paper"><b>進化のヒント</b><p>${h}</p><small>同点なら、最後に育てた能力が上位。</small></div>
 ${btn('setGoal',state.goal===id?'目標を外す':'この姿を目指す','primary',id)}
 ${btn(back,source==='album'?'図鑑に戻る':'戻る','text')}`,back)
}
async function share(){
 const text='30日間で「'+forms[lastId].name+'」に進化！ 図鑑 '+Object.keys(state.seen).length+'/50。君はどう育てる？'
 const url=location.origin+location.pathname
 if(navigator.share)try{await navigator.share({title:document.title,text,url});return}catch(e){if(e.name==='AbortError')return}
 let ok=false
 try{await navigator.clipboard.writeText(text+'\n'+url);ok=true}catch{}
 panel(ok?'コピー完了！':'結果をシェア','<textarea readonly rows="5"></textarea>'+btn('close','閉じる'))
 const field=dialog.querySelector('textarea');field.value=text+'\n'+url;if(!ok)field.select()
}
const actions={
 start,menu,album,home,share,pick:choose,
 swap(){const p=state.run;if(!p.swapped&&p.skip){p.swapped=true;p.skip--;save();render()}},
 sound(){state.sound=!state.sound;music();audioButton();save()},
 close:()=>dialog.close(), help:()=>help(),rules:()=>help('menu'),
 ask:()=>panel('やり直す？','<p>育成中の記録は消えます。進化図鑑と目標は残ります。</p>'+btn('reset','1日目からやり直す','primary')+btn('menu','キャンセル'),'menu'),
 reset(){state.run=null;start()},
 tab(n){page=n;album()},detail:n=>detail(n,'album'),goal:()=>detail(state.goal,'close'),
 setGoal(n){state.goal=state.goal===n?null:n;save();dialog.close();if(mode==='game')render();else start()}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled||busy)return
 if(b.dataset.action!=='sound')music()
 if(b.dataset.action!=='pick')blip()
 actions[b.dataset.action]?.(Number(b.dataset.n))
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)song.pause();else if(mode!=='home')music()})
$('[data-action=menu]').innerHTML=svg('menu')
$('header [data-action=album]').innerHTML=svg('album')
home()
for(let i=0;i<5;i++){const im=new Image();im.src='suit'+i+'.webp'}
