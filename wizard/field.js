import {places,enemies,seals,unlocked,lock,allFound} from './game.js'

export const starts=[[50,82],[50,86],[50,86],[50,87]]
// Feet positions in percent, shared by the drawing and tap navigation.
export function entities(s){
 const a=s.area,won=i=>s.won.includes(i),list=[]
 const add=(id,label,x,y,art,size=15,tag='',foe=false)=>list.push({id,label,x,y,art,size,tag,foe})
 const monster=(id,x,y,size=15)=>{
  const e=enemies[id]
  if(!won(id))add('m'+id,e.name,x,y,id,size,lock(s,id)?'lock':e.boss?'boss':'fight',true)
 }
 const treasure=(x,y)=>add('chest','宝箱',x,y,s.chests.includes(a)?13:12,11)
 const gate=(x,y)=>add('gate','転移の水晶',x,y,14,13,'portal')
 if(a===0){
  add('sage','ソル学院長',50,32,9,16,'talk')
  add('shop','道具屋のミナ',20,48,10,15,'shop')
  add('rest','回復の泉',34,73,14,12,'heart')
  treasure(66,71)
  if(s.starter>=0)monster(0,61,50,13)
  if(won(0))gate(81,48)
 }else if(a===1){
  monster(1,28,56)
  monster(2,72,56,18)
  monster(3,50,32,21)
  if(won(3))gate(50,24)
  add('boy','見習いのテオ',23,34,11,14,s.friend?'talk':'help')
  treasure(73,72)
 }else if(a===2){
  monster(4,24,53)
  monster(5,74,54,16)
  monster(6,45,66,17)
  monster(7,50,32,23)
  if(won(7))gate(50,25)
  add('stone','月の石碑',29,36,s.puzzle?14:15,13,s.puzzle?'':'rune')
  treasure(71,36)
 }else{
  monster(8,25,53,15)
  monster(9,75,53,16)
  monster(10,50,65,19)
  monster(11,50,35,25)
  if(won(11))add('dragon',s.ending?'星竜への再挑戦':'星竜の声',50,35,11,24,s.ending?'boss':'talk',true)
  treasure(68,68)
 }
 return list
}

export function quest(s){
 const a=s.area,won=id=>s.won.includes(id)
 if(!a){
  if(s.starter<0)return ['sage','学院長に話しかけよう','今日は魔法使いの試験だよ。まずはソル先生から、最初の魔法を教わろう！']
  if(!won(0))return ['m0','初めての魔法を使おう','練習相手は、しずくもち！　さっき覚えた魔法で腕試しだよ。']
  if(!s.ending)return ['gate',places[unlocked(s)]+'へ','緑の水晶から出発しよう。学院の泉に触れると、いつでも全回復できるよ。']
 }
 if(a>0&&!won(a*4-1)){
  const id=4*a-1
  if(seals(s)<2){
   let target=[id-3,id-2,id-1].find(i=>i>0&&!won(i))
   return ['m'+target,(a===1?'森の魔物を倒そう':a===2?'神殿の魔物を倒そう':'塔の結界を解こう')+'　'+seals(s)+'/2',
    ['森の魔物を倒して、新しい魔法を覚えよう。2体倒せば、森の奥へ進めるよ。','魔物を2体倒して石碑の謎を解けば、氷竜と戦えるよ。','魔物を2体倒せば、星竜に挑めるよ。ポーションの準備はいい？'][a-1]]
  }
  if(a===2&&!s.puzzle)return ['stone','月の石碑の謎を解こう','石碑に書かれた詩に、魔法を使う順番が隠されているよ。']
  return ['m'+id,enemies[id].name+'に挑もう',['森の巨兵が目を覚ましたよ！　大技は防御でしのいでね。','氷竜の吐息で凍えてしまいそう。炎の魔法で氷をとかそう！','星竜の弱点は毎ターン変わるよ。星灯りの力をためて、流星を呼ぼう。'][a-1]]
 }
 if(a&&a<3&&!s.ending)return ['gate',places[a+1]+'へ','試練を乗り越えたね。緑の水晶に触れて、次の場所へ進もう！']
 if(a===3&&!s.ending)return ['dragon','星竜の声を聞こう','杖が震えてる。まだ、最後にやることがあるみたい。']
 if(allFound(s))return [a===3?'dragon':'travel','星竜に再挑戦しよう','すべての魔物と宝を見つけたね！　次は、塔の頂でさらに強い星竜に挑もう。']
 if(a===1&&!s.friend)return ['boy','見習いのテオを助けよう','森の奥で、誰かがまだ助けを待ってるよ。']
 if(!s.chests.includes(a))return ['chest','宝箱を開けよう','すべての宝箱と魔物を見つけて、森でテオを助けると、特別な称号がもらえるよ。']
 const foe=entities(s).find(e=>e.foe&&e.id!=='dragon')
 if(foe)return [foe.id,foe.label+'を倒そう','全12種類の魔物に勝利して、魔物図鑑を完成させよう。']
 const target=(!s.friend)?1:[0,1,2,3].find(i=>!s.chests.includes(i)||[4,5,6,8,9,10].some(id=>Math.floor(id/4)+1===i&&!won(id)))
 return ['travel',places[target??3]+'へ','残った魔物や宝箱を探そう。魔法使いの旅は、まだまだ続くよ。']
}

// A walkable grid follows the stone roads, stairs and the interiors of each plaza.
function walkable(a,x,y){
 if(x<9||y<9||x>91||y>93)return false
 const d=Math.abs(50-x)
 const ellipse=(cx,cy,rx,ry)=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1
 if(a===0)return ellipse(50,47,27,21)||(d<=5&&y>16)||(y>=43&&y<=50)||
  (y>47&&y<75&&d<33)||(y>74&&y<92&&d<17)
 if(a===1)return ellipse(50,48,31,31)||(d<=6&&y>16)||(y>43&&y<66)||ellipse(71,70,9,6)||ellipse(25,34,9,5)
 if(a===2)return ellipse(50,50,28,20)||(d<=6&&y>20)||(y>=48&&y<=54)||(d<24&&y>32&&y<47)
 return ellipse(50,50,39,29)||(d<=6&&y>16)
}
const grids=[]
const xy=i=>[i%101,Math.floor(i/101)]
export function path(a,from,to){
 const points=grids[a]??=Array.from({length:10201},(_,i)=>i).filter(i=>walkable(a,...xy(i)))
 const nearest=([x,y])=>{
  let best=0,cost=Infinity
  for(const i of points){
   let d=(i%101-x)**2+(Math.floor(i/101)-y)**2
   if(d<cost){cost=d;best=i}
  }
  return best
 }
 const prev=new Int16Array(10201).fill(-2)
 for(const i of points)prev[i]=-1
 const start=nearest(from),end=nearest(to)
 prev[start]=start
 const queue=[start]
 for(let k=0;k<queue.length&&prev[end]<0;k++){
  const p=queue[k]
  for(const d of [-101,101,1,-1,100,102,-100,-102])if(prev[p+d]===-1){
   prev[p+d]=p;queue.push(p+d)
  }
 }
 if(prev[end]<0)return [from]
 const steps=[]
 for(let n=end;n!==start;n=prev[n])steps.unshift(xy(n))
 return [from,...steps]
}
