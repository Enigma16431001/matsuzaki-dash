import * as G from './game.js'
import {entities,quest,path,starts} from './field.js'
import {icon,sprite} from './icons.js'

const $=q=>document.querySelector(q)
const stage=$('#stage'),overlay=$('#overlay'),toast=$('#toast')
const SAVE='matsuzaki.wizard.v1',SOUND='matsuzaki.wizard.audio'
const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
function load(){
 try{const data=JSON.parse(read(SAVE));return G.valid(data)?data:null}catch{return null}
}
let s=load(),scene='opening',silent=read(SOUND)==='off',blocked=false
let walking=0,feet,afterClose=null,lineNext=null,inside='',noteTimer,saveOK=true
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const wait=t=>new Promise(r=>setTimeout(r,motion.matches?Math.min(t,100):t))
const title='マツザキと星灯りの杖'
const names={0:'マツザキ',8:'ルネ',9:'ソル学院長',10:'ミナ',11:'テオ',12:'宝箱',14:'回復の泉',15:'月の石碑',dragon:'星竜'}
function save(){
 saveOK=write(SAVE,JSON.stringify(s))
 if(!saveOK)note('自動保存ができません。ブラウザの設定をご確認ください。')
}
function note(msg){
 toast.textContent=msg;toast.classList.add('on')
 clearTimeout(noteTimer);noteTimer=setTimeout(()=>toast.classList.remove('on'),2400)
}

// Both music tracks are local and start only after interacting with the game.
const music=new Audio()
music.loop=true;music.preload='none';music.volume=.27
let playing='',engaged=false,ctx
function soundtrack(){
 if(!engaged||silent||document.hidden){music.pause();return}
 const track=scene==='battle'&&s?.b?.hp&&s?.hp?'duel':'stars'
 if(playing!==track){playing=track;music.src=track+'.mp3'}
 if(music.paused)music.play().catch(()=>{})
}
function unlockAudio(){
 engaged=true
 if(silent)return
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{}
 soundtrack()
}
// Brief UI and spell sound effects.
function fx(kind='tap'){
 if(silent||!ctx||document.hidden)return
 const [a,b,d,g]=({tap:[940,670,.055,.045],spell:[250,1320,.36,.092],
  win:[800,1910,.53,.078],hurt:[146,36,.24,.13],block:[540,210,.13,.08]})[kind]
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.type=kind==='hurt'?'triangle':'sine'
 o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.01)
 v.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+d+.01)
}
document.addEventListener('visibilitychange',soundtrack)
const btn=(a,label,cls='',attr='')=>`<button type="button" data-a="${a}" class="${cls}" ${attr}>${label}</button>`
const square=(a,k,alt)=>btn(a,icon(k),'round',`aria-label="${alt}" title="${alt}"`)
const sound=()=>square('sound',silent?'mute':'sound',silent?'音をオンにする':'音をオフにする')
const mainBtn=(a,l)=>btn(a,`<i></i><span>${l}</span>${icon('chevron')}`,'gold')
const plain=(a,l)=>btn(a,l,'plain')
const particles=(n=24)=>'<div class="dust" aria-hidden="true">'+Array.from({length:n},(_,i)=>`<i style="left:${(i*23.57+3)%100}%;top:${(53.742*i+9)%100}%;--dur:${3+i%6}s;animation-delay:-${i*.821}s"></i>`).join('')+'</div>'
const money=()=>`<span class="coins">${icon('coin')} ${s.gold} G</span>`
const meter=(cur,max,cls)=>`<div class="meter ${cls}"><b style="width:${Math.max(0,Math.min(100,100*cur/max))}%"></b></div>`
const gems=()=>`<span class="gems">${[0,1,2,3].map(n=>`<i class="${s.charge>n?'lit':''}"></i>`).join('')}</span>`
function buttons(){return `<div class="tools">${sound()}${square('menu','menu','メニュー')}</div>`}
function heroHUD(){
 return `<div class="hud">
   <div class="face">${sprite(0)}</div>
   <div class="health">
    <div class="hero-label"><b>マツザキ</b><span>Lv. ${G.level(s)}</span>${gems()}</div>
    <div class="stat">HP ${meter(s.hp,G.hpMax(s),'hp')}<small>${s.hp} / ${G.hpMax(s)}</small></div>
    <div class="stat">MP ${meter(s.mp,G.mpMax(s),'mp')}<small>${s.mp} / ${G.mpMax(s)}</small></div>
   </div>
  </div>`
}
function show(name,html){
 cancelAnimationFrame(walking);walking=0
 scene=name
 stage.className=name
 stage.innerHTML=html
 close()
 soundtrack()
}
function close(){
 overlay.replaceChildren();inside='';stage.inert=false;lineNext=null;afterClose=null
}
function modal(id,content,kind='',back=null){
 inside=id;afterClose=back;stage.inert=true
 overlay.innerHTML=`<div class="veil ${kind}"><section role="dialog" aria-modal="true" class="panel window" tabindex="-1">${content}</section></div>`
 overlay.querySelector('section').focus({preventScroll:true})
}
function windowBox(id,heading,body,back=null,extra=''){
 modal(id,`<div class="winHead"><h2>${icon('star')}${heading}</h2>${square('close','close','閉じる')}</div><div class="scroll">${body}</div>`,extra,back)
}
function confirmAction(msg,description,go,label,back=null){
 windowBox('ask',msg,`<p>${description}</p><div class="ask">${plain('close','やめる')}${mainBtn(go,label)}</div>`,back)
}
function narrate(script,done=close){
 let n=0
 function advance(){
  if(n>=script.length){close();done();return}
  const [who,words,cta='次へ']=script[n++]
  const portrait=who==='dragon'?sprite(11,true):sprite(who)
  modal('talk',btn('next',`<div class="speaker">${portrait}</div>
    <div class="lines"><b>${names[who]}</b><p>${words}</p><span>${cta} ${icon('chevron')}</span></div>`,'dialogue'),'story')
  lineNext=advance
 }
 advance()
}
function opening(){
 feet=null
 show('opening',`<picture class="cover"><source media="(max-aspect-ratio: 1/1)" srcset="phone.webp"><img alt="" src="key.webp"></picture>
 <div class="shade"></div>${particles(44)}<i class="comet"></i>
 <div class="title-tools">${sound()}</div>
 <div class="mast">
  <h1><img src="title.svg" alt="${title}"></h1>
  <div class="play-options">
    ${s?mainBtn('continue','つづきから'):mainBtn('new','冒険をはじめる')}
    ${s?`<div class="resume">Lv. ${G.level(s)}　${s.ending?'クリア後':G.places[s.area]}</div>`:''}
    <div class="minor">${s?btn('new',icon('staff')+'はじめから'):''}${btn('help',icon('book')+'遊び方')}</div>
  </div>
 </div>`)
}
function newAdventure(){
 s=G.newGame();save();feet=null;field()
 narrate([
  [9,'マツザキ、空を見てごらん。昨夜から、星がひとつずつ消えている。'],
  [0,'先生、僕、まだ火花ひとつ出せません。それでも、あの星を取り戻せますか？'],
  [9,'杖を振るうとき、誰の顔が浮かぶか。それが最後の試験の答えじゃ。','魔法を選ぶ']
 ],choose)
}
function choose(){
 modal('choice',`<h2>${icon('staff')}最初の魔法を選ぼう</h2>
  <p>得意な魔法は消費MPが1少なく、威力もアップ。残りの魔法は森で覚えられます。</p>
  <div class="rows">${G.spells.map((name,i)=>btn('learn:'+i,`<em class="element ${G.keys[i]}">${icon(G.keys[i])}</em>
    <span><b>${G.schools[i]}の魔法　${name}</b><small>${G.perks[i]}　・　消費MP 3</small></span>${icon('chevron')}`,'row')).join('')}</div>`)
}
function learn(i){
 s.starter=i;save();field();fx('win')
 narrate([[8,'やった！　「'+G.spells[i]+'」を覚えたね。僕はルネ。君の銀色のバッグ、昼寝にぴったりだなあ。'],
 [8,'まずは、しずくもちと腕試しだ。地図の魔物か、下の金色のボタンを押してみて。','広場へ']])
}
function resume(){
 if(s.b){battle();if(s.hp===0)lose();else if(s.b.hp<=0)win();return}
 field()
 if(s.starter<0)choose()
}
function field(){
 const area=s.area
 feet??=[...starts[area]]
 const [target,goal,advice]=quest(s)
 const protagonists=entities(s)
 const objects=protagonists.map(e=>{
  const active=e.id===target
  let badge=e.tag==='help'||active?'!':e.tag?icon(e.tag):''
  return btn('meet:'+e.id,`<span class="shadow"></span>${sprite(e.art,e.foe)}
    ${badge?`<span class="badge ${active?'highlight':e.tag}">${badge}</span>`:''}`,
    'actor '+(active?'target ':'')+e.tag,
    `aria-label="${e.label}" title="${e.label}" style="left:${e.x}%;top:${e.y}%;width:${e.size}%;z-index:${e.y}"`)
 }).join('')
 const caption=target==='travel'?'行き先を選ぶ':target==='gate'?'次の場所へ':target==='chest'?'宝箱を開ける':target==='stone'?'石碑を調べる':target==='dragon'&&s.ending?'星竜に再挑戦':target.startsWith('m')?'戦いに向かう':'話しかける'
 show('field',`<div class="backdrop"></div>${particles(18)}
 <div class="board">
  <header>${heroHUD()}${buttons()}</header>
  <section class="world">
    <div class="place"><span>${G.chapters[area]}</span><h2>${G.places[area]}</h2>${money()}</div>
    <div class="map-frame"><div class="map tile-${area}" aria-label="冒険マップ">
      ${objects}${particles(20)}
      <div id="hero"><span class="shadow"></span><div id="walker">${sprite(0)}</div>${sprite(8,false,'familiar')}</div>
      <div class="marker"></div>
    </div></div>
  </section>
  <section class="orders">
    <article class="panel guidance">
      <div class="mission"><div class="cat">${sprite(8)}</div><div class="goal"><h3>${goal}</h3><p>${advice}</p></div></div>
      ${mainBtn('go',caption)}
    </article>
    <nav>${btn('travel',icon('compass')+'移動')}${btn('book',icon('book')+'魔導書')}${btn('bag',icon('bag')+'持ち物')}</nav>
  </section>
 </div>`)
 positionHero(feet)
}
function positionHero([x,y],pose=0,flip=false){
 const el=$('#hero'),walker=$('#walker')
 el.style.left=x+'%';el.style.top=y+'%';el.style.zIndex=Math.round(y)+1
 walker.style.transform=flip?'scaleX(-1)':''
 if(walker.dataset.pose!==String(pose)){walker.innerHTML=sprite(pose);walker.dataset.pose=pose}
}
function walkTo(point,entity){
 cancelAnimationFrame(walking)
 const route=path(s.area,feet,point)
 const marker=$('.marker')
 marker.style.left=route.at(-1)[0]+'%';marker.style.top=route.at(-1)[1]+'%'
 marker.classList.add('here')
 let t0=performance.now()
 function step(time){
  if(scene!=='field'||inside){walking=0;return}
  const f=motion.matches?route.length:Math.max(0,(time-t0)/12)
  let i=Math.floor(f)
  if(i>=route.length-1){
   walking=0;marker.classList.remove('here')
   feet=route.at(-1)
   positionHero(feet,entity&&entity.y<feet[1]?2:0)
   if(entity)interact(entity.id)
   return
  }
  const [x,y]=route[i],dx=route[i+1][0]-x,dy=route[i+1][1]-y
  feet=[x+dx*(f-i),y+dy*(f-i)]
  positionHero(feet,(dx?4:dy<0?2:0)+(Math.floor(f/8)%2),dx<0)
  walking=requestAnimationFrame(step)
 }
 walking=requestAnimationFrame(step)
}
function meet(id){
 if(id==='travel')return travel()
 const e=entities(s).find(o=>o.id===id)
 if(e)walkTo([e.x+(e.x>62?-6:e.x<38?6:0),e.y+12],e)
}
function interact(id){
 if(id.startsWith('m')){
  const i=Number(id.slice(1)),locked=G.lock(s,i)
  if(locked)return narrate([[8,locked]])
  if(G.enemies[i].boss){
   const intro={3:'ずっとこの森を照らしてくれた巨兵だ。胸の宝石に絡んだ影を、魔法でほどこう！',7:'ねえ、氷の中に一本の羽根がある。星竜が泣いて落としたのかな。',11:'星を呑んでいたのは、空を守るはずの星竜だ。どうして、あんなに怯えてるんだろう。'}
   return narrate([[8,intro[i],'戦闘開始']],()=>startFight(i))
  }
  return startFight(i)
 }
 if(id==='chest'){
  const item=G.openChest(s)
  if(!item)return note('宝箱はもう空っぽです')
  save();field();fx('win')
  return narrate([[12,item+' を手に入れた！','受け取る']])
 }
 if(id==='sage'){
  if(s.starter<0)return choose()
  return narrate([[9,s.ending?'その杖から、道に迷った誰かが帰ってこられる光が見える。立派になったな。':'困ったら学院の泉へ帰っておいで。旅の記録は、いつでも魔導書から読めるぞ。']])
 }
 if(id==='rest'){
  G.heal(s);save();field();fx('win')
  return narrate([[14,'きらめく水に触れると、杖がやさしく光った。HPとMPが全回復した！']])
 }
 if(id==='shop')return shop()
 if(id==='gate')return move(s.area?s.area+1:G.unlocked(s))
 if(id==='boy'){
  if(s.friend)return narrate([[11,'ルネ、きみの羽根でくすぐったら、今度は僕まで眠れないよ。']])
  if(G.seals(s)<2)return narrate([[11,'帰り道にキノコとオオカミがいて、怖くて通れないんだ……。'],[8,'2体とも倒したら、もう一度この子に会いに来よう。']])
  s.friend=true;s.mp+=6;save();field();fx('win')
  return narrate([[11,'助かった！　僕はテオ。お礼に、魔力を宿す「宵星のお守り」をあげる。'],[0,'銀のバッグにつけておくよ。……あ、ルネ。かじっちゃだめだって。'],[8,'最大MPが6上がったよ！　……ちょっと味見しただけだよ。']])
 }
 if(id==='stone'){
  if(s.puzzle)return note('封印はすでに解かれています')
  sequence=[];return rune()
 }
 if(id==='dragon'){
  if(!s.ending)return finale()
  confirmAction('星竜の試練　Lv. '+(s.rank+1),'全回復して強化された星竜と戦います。勝利するたびに、次の星竜が強くなります。','challenge','挑戦する')
 }
}
let sequence=[]
function rune(error=false){
 windowBox('runes','月の石碑',`<div class="poem">
 ${sprite(15)}<p>はじめに小さな火がともり、<br>そよ風がその火を運ぶ。<br>最後に湖は凍り、月を映す。</p></div>
 <p class="center">${error?'石碑が光を失った。もう一度！':'詩の順に、魔法を3つ選ぼう。'}</p>
 <div class="slots">${[0,1,2].map((_,i)=>`<i class="${G.keys[sequence[i]]||''}">${sequence[i]!=null?icon(G.keys[sequence[i]]):i+1}</i>`).join('')}</div>
 <div class="runes">${G.keys.map((k,i)=>btn('rune:'+i,icon(k)+G.schools[i],k)).join('')}</div>`)
}
function light(i){
 sequence.push(i)
 if(sequence.length<3)return rune()
 if(sequence.join('')!=='021'){sequence=[];return rune(true)}
 s.puzzle=true;save();field();fx('win')
 narrate([[8,'氷の下で星が瞬いた！　石碑の封印が解けたよ。']])
}
const arrivals=[
 [[8,'ただいま、学院！　緑の水晶の泉で休んだり、お店で杖を強くしたりできるよ。']],
 [[8,'森に着いたよ。森の奥に、星のかけらがあるはずだよ。'],[0,'バッグから声がすると思ったら、もう寝床を作ってる……。ルネ、道案内も頼むよ。']],
 [[8,'月鏡の神殿だ。雪の足跡が、石碑の前で途切れているよ。']],
 [[0,'星がこんなに近いのに、見えるのは真っ黒な影ばかりだ。'],[8,'塔の上から、誰かが助けを呼んでる。急ごう！']]
]
function move(n){
 if(n<0||n>G.unlocked(s))return
 const first=(s.visited??1)&(1<<n)
 s.visited=(s.visited??1)|(1<<n);s.area=n;feet=null;save();field()
 if(!first)narrate(arrivals[n])
}
function travel(){
 windowBox('travel','行き先を選ぶ',`<div class="rows">${G.places.map((p,i)=>{
  const locked=i>G.unlocked(s)
  return btn('move:'+i,`<span class="preview tile-${i}"></span><span><b>${p}</b><small>${locked?'未解放':s.area===i?'現在地':i===0?'無料で全回復・道具屋':s.won.includes(i*4-1)?'試練クリア':'試練に挑戦'}</small></span>${icon(locked?'lock':s.area===i?'star':'chevron')}`,'row',locked||s.area===i?'disabled':'')
 }).join('')}</div>`)
}
function shop(){
 windowBox('shop','ミナの道具屋',`<div class="shophead">${sprite(10)}<p>杖やマントは買ったらすぐに装備するよ。<br>${money()}</p></div>
 <div class="rows">${G.wares(s).map(([name,desc,price,sold,symbol],i)=>btn('buy:'+i,
  `${icon(symbol)}<span><b>${name}</b><small>${desc}</small></span><em>${sold?'上限':price+' G'}</em>`,
  'row',sold||price>s.gold?'disabled':'')).join('')}</div>`)
}
function bag(){
 windowBox('bag','銀のバッグ',`<div class="summary">${sprite(0)}<div><b>${G.rankName(s)}</b>
 <p>Lv. ${G.level(s)}　${money()}<br>HP ${s.hp}/${G.hpMax(s)}　MP ${s.mp}/${G.mpMax(s)}</p></div></div>
 <div class="rows">${btn('drink',`${icon('bottle')}<span>星のポーション ×${s.potions}<small>HPを43、MPを9回復</small></span>使う`,'row',!s.potions||s.hp===G.hpMax(s)&&s.mp===G.mpMax(s)?'disabled':'')}
 <div class="row">${icon('staff')}<span>星灯りの杖 ＋${s.wand}<small>魔法の威力 ＋${4*s.wand}</small></span></div>
 <div class="row">${icon('shield')}<span>${s.coat?'月織りのマント':'見習いのマント'}<small>${s.coat?'最大HP ＋20':'学院の青いマント'}</small></span></div>
 ${s.friend?`<div class="row">${icon('star')}宵星のお守り　最大MP ＋6</div>`:''}</div>
 ${s.area===0?mainBtn('shop','道具屋へ'):plain('move:0','学院に戻る')}`)
}
const actions=[...G.spells,'防御','ポーション','流星群']
const symbols=[...G.keys,'shield','bottle','star']
function startFight(id,challenge=false){
 if(s.b||(!challenge&&s.won.includes(id))||G.lock(s,id))return
 if(challenge)G.heal(s)
 G.encounter(s,id,challenge);save();battle()
}
function battle(){
 const e=G.enemies[s.b.id],next=G.intent(s)
 const locked=G.known(s),ready=s.charge===4
 const attackList=actions.map((name,i)=>{
  const button=G.canAct(s,i),p=G.preview(s,i)
  const open=i>=3||locked.includes(i),weak=i===next.weak
  const meta=[
   'MP '+G.cost(s,0),'MP '+G.cost(s,1),'MP '+G.cost(s,2),'MP +7','×'+s.potions,ready?'発動可':s.charge+'/4'
  ][i]
  const hint=[p.hit+' ダメージ',p.hit+' ＋ 半減',p.hit+' ＋ HP 8','ダメージ '+p.back+' に軽減','HP 43・MP 9','威力 '+p.hit+'・MP +4'][i]
  return btn('act:'+i,`<div class="spell-label">${icon(open?symbols[i]:'lock')}<b>${open?name:'未習得'}</b></div>
   <div class="properties"><span>${open?meta:'森で習得'}</span>${open?`<small>${hint}</small>`:''}</div>
   ${weak&&open?'<i>弱点</i>':''}`,'action '+(open?symbols[i]:'sealed')+(weak?' weak':'')+(ready&&i===5?' ready':''),button?'':'disabled')
 }).join('')
 const hint=next.big?'大技がくる！　防御でダメージを軽減':ready?'星の力が満ちた！　流星群を放とう':s.mp<3?'防御でMPを7回復できるよ':'弱点を狙うと星の力が2つたまるよ'
 show('battle',`<div class="backdrop"></div>
 <div class="combat">
  <header>${heroHUD()}${buttons()}</header>
  <section class="arena tile-${s.area}">
    <div class="vignette"></div>${particles(16)}
    <div class="enemyHUD">
     <div><b>${e.boss?icon('boss'):''} ${e.name}${s.b.tier?' ＋'+s.b.tier:''}</b><small>${s.b.hp} / ${s.b.max}</small></div>
     ${meter(s.b.hp,s.b.max,'red')}
    </div>
    <div id="caster" class="fighter"><span class="shadow"></span>${sprite(6)}</div>
    <div id="enemy" class="fighter ${e.boss?'large':e.id===0?'tiny':''}"><span class="shadow"></span>${sprite(e.id,true)}</div>
    <div id="vfx" aria-hidden="true"></div>
    <div class="forecast ${next.big?'warn':''}"><span>次の攻撃</span> <b>${next.name}</b> <strong>${next.damage}</strong>${next.big?' !':''}</div>
  </section>
  <section class="commands">
   <div class="turn"><span>TURN ${String(s.b.turn).padStart(2,'0')}</span><b>行動を選ぶ</b>
    <div class="weakness ${G.keys[next.weak]}">弱点 ${icon(G.keys[next.weak])}${G.schools[next.weak]}</div></div>
   <div class="attacks">${attackList}</div>
   <p class="tip" aria-live="polite">${hint}</p>
  </section>
 </div>`)
}
function flash(side,text,style=''){
 const box=document.createElement('div')
 box.className='damage '+side+' '+style;box.textContent=text
 $('#vfx').appendChild(box)
}
async function act(i){
 if(blocked||!G.canAct(s,i))return
 const predicted=G.intent(s)
 blocked=true
 const result=G.cast(s,i)
 save()
 $('.commands').classList.add('busy');$('.tip').textContent='マツザキの '+actions[i]+'！'
 $('#caster .sprite').outerHTML=sprite(7)
 const target=i===3||i===4?'left':'right',k=symbols[i]
 $('#vfx').innerHTML=`<div class="sigil ${k} ${target}">${icon(k)}${Array.from({length:12},(_,j)=>'<i style="--j:'+j+'"></i>').join('')}</div>`
 fx(i===3?'block':'spell')
 await wait(255)
 if(result.hit){
  flash('right',(result.bonus?'弱点！ ':'')+'−'+result.hit,result.bonus?'golden':'')
  $('#enemy').classList.add('struck')
  $('.enemyHUD .meter b').style.width=s.b.hp/s.b.max*100+'%'
  $('.enemyHUD small').textContent=s.b.hp+' / '+s.b.max
 }else flash('left',i===3?'防御！':'回復！','good')
 await wait(400)
 if(!s.b.hp){
  $('#enemy').classList.add('vanish')
  await wait(265);blocked=false;win();return
 }
 $('#caster .sprite').outerHTML=sprite(6)
 $('.tip').textContent=G.enemies[s.b.id].name+'の '+predicted.name+'！'
 $('#enemy').classList.remove('struck');$('#enemy').classList.add('strike')
 await wait(155)
 fx(i===3?'block':'hurt')
 $('#caster').classList.add('struck')
 flash('left','−'+result.back,i===3?'good':'')
 $('.hud').outerHTML=heroHUD()
 await wait(440)
 blocked=false
 if(s.hp===0)lose()
 else battle()
}
function win(){
 const reward=G.victory(s)
 if(!reward)return
 const {enemy:e,up,learn,tier}=reward
 save();soundtrack();fx('win')
 const detail=[
  up?'レベルアップ！　Lv. '+G.level(s):'',
  learn!==undefined?G.schools[learn]+'の魔法「'+G.spells[learn]+'」を習得！':'',
  tier?'星竜の試練　Lv. '+tier+'　達成！':e.boss?'星のかけらを手に入れた！':'',
  up||e.boss?'HP・MPが全回復した':'HP ＋16　MP ＋6'
 ].filter(Boolean)
 modal('victory',`<div class="victory"><div class="award">${sprite(0)}</div>
   <h2>${icon('star')}勝利！${icon('star')}</h2>
   <p>${e.name}を倒した！</p>
   <div class="loot">＋${e.xp} EXP　＋${e.gold} G</div>
   <ul>${detail.map(t=>'<li>'+t+'</li>').join('')}</ul>
   ${mainBtn('after:'+e.id,tier?'塔に戻る':'次へ')}</div>`)
}
function afterFight(id){
 field()
 if(id===0)return narrate([
  [9,'合格じゃ。森と神殿、そして塔に散った星のかけらを、3つ集めておいで。'],
  [8,'あの緑の水晶から森へ行けるよ。回復は泉、杖の強化はお店だよ。']])
 if(id===3)return narrate([[0,'巨兵の胸に、小さな芽が出てる。森を守れるようになったんだね。'],[8,s.friend?'テオも無事に帰れそうだね。次は月鏡の神殿だ！':'あれ？　木の陰に、まだ誰かいるみたい。出発する前に話してみる？']])
 if(id===7)return narrate([[8,'氷の中の声、聞こえた？　「もう誰も、道に迷わないように」って。'],[0,'あの声の主に会いたい。最後のかけらを探しに、星渡りの塔へ行こう。']])
 if(id===11&&!s.ending)finale()
}
function lose(){
 soundtrack()
 modal('lost',`<div class="victory">${sprite(8)}<h2>ちょっとひと休み</h2>
 <p>経験値や装備はそのまま。全回復して、もう一度挑戦できます。</p>
 ${mainBtn('retry','もう一度戦う')}${plain('escape','地図に戻る')}</div>`)
}
function finale(){
 narrate([
  ['dragon','空を守りたかった。消えそうな星を、ひとつずつ呑み込んだ。そうすれば、誰も失わずに済むと思った。'],
  [0,'でも空が暗くなって、君まで帰れなくなったんだね。'],
  [8,'星のかけらが3つ、杖の中で光ってる。マツザキは、誰のために魔法を使いたい？','最後の試験へ']
 ],()=>{
  modal('answer',`<div class="victory">${sprite(0)}<h2>最後の魔法</h2>
   <p>マツザキは杖を握りしめた。</p>${mainBtn('end:0','星竜の帰り道を照らす')}${plain('end:1','町のみんなへ星を届ける')}</div>`)
 })
}
function finish(i){
 s.ending=i?'星送り':'道しるべ';save();fx('win')
 narrate([[0,'星灯りの杖よ。僕の魔力を全部使ってもいい。'+(i?'あの町の窓に、ひとつずつ光を！':'あの子が帰る道に、灯りを！')],
 ['dragon',i?'窓辺の灯りが、星座みたいだ。ああ、わたしにも帰る場所が見える。':'光の道が、空まで続いている。わたしは……ひとりで守らなくてもいいんだ。'],
 [9,'マツザキ。杖の力を誰かのために使えたな。今日から君は、一人前の魔法使いじゃ。','認定証を受け取る']],ending)
}
function ending(){
 show('ending',`<picture class="cover"><source media="(max-aspect-ratio: 1/1)" srcset="phone.webp"><img src="key.webp" alt=""></picture>
 <div class="shade"></div>${particles(54)}
 <article class="panel certificate">
  <div class="seal">${icon('star')}</div>
  <p>星灯りの魔法学院</p><h2>魔法使い認定証</h2>
  <div class="graduates">${sprite(0)}${sprite(8)}</div>
  <h3>マツザキ</h3><strong>${G.rankName(s)}</strong>
  <p>${s.ending==='星送り'?'町に星を届けた':'星竜に帰り道を示した'}君を<br>ここに魔法使いと認めます。</p>
  <div class="results">Lv. ${G.level(s)}　魔物 ${s.won.length}/12　宝箱 ${s.chests.length}/4</div>
  ${mainBtn('return','冒険を続ける')}${plain('title','タイトルへ')}
 </article>`)
}
function book(){
 const xp=G.levels[G.level(s)]
 const dex=G.enemies.map((e)=>{
  const seen=s.won.includes(e.id)
  return `<div class="entry ${seen?'':'unknown'}">${sprite(e.id,true)}<span>${seen?e.name:'？？？'}</span></div>`
 }).join('')
 windowBox('book','マツザキの魔導書',`<div class="book-title">${G.rankName(s)}　Lv. ${G.level(s)}</div>
 <p>経験値 ${s.xp}　${xp?'次のレベルまで '+(xp-s.xp):'最高レベル'}<br>星のかけら ${G.stars(s)}/3　宝箱 ${s.chests.length}/4　テオ ${s.friend?'救出済':'未救出'}</p>
 <div class="rows">${G.known(s).map(i=>`<div class="row ${G.keys[i]}">${icon(G.keys[i])}<span>${G.spells[i]} ${s.starter===i?'〈得意〉':''}<small>${G.perks[i]}</small></span>MP ${G.cost(s,i)}</div>`).join('')}
 <div class="row star">${icon('star')}<span>流星群<small>星の力を4つ使って大ダメージ</small></span>MP +4</div></div>
 <h3>魔物図鑑　${s.won.length}/12</h3><div class="dex">${dex}</div>
 ${s.ending?plain('certificate','認定証を見る'):''}`)
}
function help(){
 windowBox('help','遊び方',`<div class="tips">
  <h3>${icon('compass')}星を取り戻す旅へ</h3>
  <p>魔法を覚えて、星のかけらを3つ集めよう。地図の人物や魔物をタップすると、近くまで歩いて会話や戦闘が始まります。金色のボタンで次の目的地に直行できます。</p>
  <h3>${icon('staff')}弱点と次の攻撃に注目</h3>
  <p>「弱点」の魔法は威力が高く、星の力が2つたまります。4つで必殺技「流星群」が使えます。敵のHPをゼロにすれば、そのターンは反撃されません。</p>
  <h3>${icon('shield')}大技の前には防御</h3>
  <p>防御するとダメージが約5分の1に減り、MPが7回復します。氷の魔法はダメージを半分に、風の魔法はHPを8回復します。</p>
  <h3>${icon('bag')}装備を整えよう</h3>
  <p>「移動」から学院へ戻れます。道具屋で杖を強化し、泉で無料回復。戦闘中は右上のメニューから撤退できます。</p>
  <h3>${icon('save')}自動セーブ</h3>
  <p>このブラウザに1人分の記録を自動保存します。再開するときは同じ端末・ブラウザで「つづきから」を選んでください。</p></div>`,
  inside==='menu'?menu:null)
}
function menu(){
 const saveText=saveOK?'自動セーブ済み':'自動セーブできません'
 const row=(act,ic,label)=>btn(act,icon(ic)+'<span>'+label+'</span>'+icon('chevron'),'row')
 windowBox('menu','メニュー',`<div class="rows">
  ${row('help','book','遊び方')}
  ${scene==='battle'?row('flee','back','戦闘から撤退'):row('travel','compass','移動')+row('bag','bag','持ち物')}
  ${row('title','portal','タイトルへ戻る')}
 </div><p class="center">${icon('save')} ${saveText}</p>`)
}
function handle(action){
 const [key,value]=action.split(':'),n=Number(value)
 if(blocked)return
 if(key==='sound'){
  silent=!silent;write(SOUND,silent?'off':'on')
  const button=$('[data-a=sound]');if(button)button.outerHTML=sound()
  unlockAudio();soundtrack();if(!silent)fx();return
 }
 unlockAudio()
 if(key!=='act')fx()
 switch(key){
  case 'new':if(s)confirmAction('はじめから遊ぶ','今の冒険の記録を上書きします。新しい冒険を始めますか？','reset','始める');else newAdventure();break
  case 'continue':resume();break
  case 'reset':newAdventure();break
  case 'go':meet(quest(s)[0]);break
  case 'next':lineNext?.();break
  case 'learn':learn(n);break
  case 'menu':menu();break
  case 'close':(afterClose||close)();break
  case 'title':opening();break
  case 'return':case 'dismiss':field();break
  case 'help':help();break
  case 'travel':travel();break
  case 'move':move(n);break
  case 'meet':meet(value);break
  case 'rune':light(n);break
  case 'shop':shop();break
  case 'buy':if(G.buy(s,n)){save();field();shop();note('購入しました')}break
  case 'bag':bag();break
  case 'book':book();break
  case 'drink':if(G.drink(s)){save();field();bag();note('HPとMPが回復しました')}break
  case 'act':act(n);break
  case 'after':afterFight(n);break
  case 'flee':confirmAction('戦闘から撤退','この戦闘を離れて全回復します。使ったポーションは戻りません。','escape','撤退する',menu);break
  case 'escape':G.exitBattle(s);save();field();break
  case 'retry':{const {id,tier}=s.b;G.exitBattle(s);startFight(id,tier>0);break}
  case 'end':finish(n);break
  case 'certificate':ending();break
  case 'challenge':startFight(11,true);break
 }
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button[data-a]')
 if(b&&!b.disabled){handle(b.dataset.a);return}
 if(inside||blocked||scene!=='field')return
 const map=event.target.closest('.map')
 if(map){
  const r=map.getBoundingClientRect()
  walkTo([(event.clientX-r.left)*100/r.width,(event.clientY-r.top)*100/r.height])
 }
})
document.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||blocked)return
 const key=e.key
 if(inside){
  if(key==='Escape'&&overlay.querySelector('[data-a="close"]'))handle('close')
  if(inside==='talk'&&['Enter',' '].includes(key)){e.preventDefault();handle('next')}
  return
 }
 if(scene==='field'&&key.startsWith('Arrow')){
  e.preventDefault()
  const x=feet[0]+({ArrowLeft:-10,ArrowRight:10}[key]||0),y=feet[1]+({ArrowUp:-10,ArrowDown:10}[key]||0)
  walkTo([x,y])
 }else if(key==='Escape'&&['field','battle'].includes(scene))handle('menu')
 else if(scene==='battle'&&/^[1-6]$/.test(key))handle('act:'+(Number(key)-1))
 else if(key==='Enter'&&scene==='field'&&!e.target.closest('button'))handle('go')
})
opening()
for(const file of ['cast','maps','monsters','arenas']){
 const preload=new Image()
 preload.fetchPriority='low'
 preload.src=file+'.webp'
}
