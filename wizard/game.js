// The campaign state is JSON. Combat turns and rewards are resolved before presentation.
export const places = ['星灯りの魔法学院','こもれびの森','月鏡の神殿','星渡りの塔']
export const chapters = ['序章','第一章','第二章','最終章']
export const schools = ['炎','氷','風']
export const keys = ['fire','ice','wind']
export const spells = ['フレア','フロスト','リーフ']
export const perks = ['威力が高い','被ダメージ半減','HPを8回復']
export const enemies = [
 // name, HP, attack, element weakness, XP, gold, charged attack
 ['しずくもち',33,6,-1,12,16,'特大しずく'],
 ['ドクベニ茸',48,10,0,16,19,'どく胞子'],
 ['風の銀狼',55,12,1,17,22,'疾風の牙'],
 ['苔むす巨兵',138,15,2,32,40,'大地震'],
 ['ヒノコ丸',85,15,1,24,26,'火柱'],
 ['氷晶の妖精',84,16,0,25,30,'氷の矢'],
 ['雪原の大熊',107,18,2,30,38,'氷雪突進'],
 ['氷竜ネーヴェ',213,20,0,45,58,'絶対零度'],
 ['かみつき魔導書',119,20,0,34,40,'禁断の一節'],
 ['夜霧の魔女',127,22,2,35,46,'夢喰い'],
 ['星蝕の騎士',154,23,1,40,50,'月影斬り'],
 ['夜を呑む星竜',298,21,2,70,100,'星崩し']
].map(([name,hp,power,weak,xp,gold,skill],id)=>({id,name,hp,power,weak,xp,gold,skill,boss:[3,7,11].includes(id)}))
export const levels=[0,12,43,75,118,172,238,315,399,494]
export function newGame(){
 return {v:1,area:0,starter:-1,xp:0,hp:52,mp:14,charge:0,potions:3,gold:10,
  won:[],chests:[],wand:0,coat:false,friend:false,puzzle:false,rank:0,ending:'',b:null}
}
export const level=s=>levels.filter(x=>s.xp>=x).length
export const hpMax=s=>45+7*level(s)+(s.coat?20:0)
export const mpMax=s=>12+2*level(s)+(s.friend?6:0)
export const stars=s=>[3,7,11].filter(id=>s.won.includes(id)).length
export const unlocked=s=>s.won.includes(0)?Math.min(3,stars(s)+1):0
export const allFound=s=>s.won.length===12&&s.chests.length===4&&s.friend
export const rankName=s=>s.ending?(allFound(s)?'星詠みの大魔法使い':s.ending+'の魔法使い'):'魔法使い見習い'
export const known=s=>s.starter<0?[]:[s.starter,...[0,1,2].filter(i=>i!==s.starter)].slice(0,1+Number(s.won.includes(1))+Number(s.won.includes(2)))
export const cost=(s,i)=>i===s.starter?3:4
export const heal=s=>{s.hp=hpMax(s);s.mp=mpMax(s)}
export function drink(s){
 if(!s.potions||(s.hp>=hpMax(s)&&s.mp>=mpMax(s)))return false
 s.potions--;s.hp=Math.min(hpMax(s),s.hp+43);s.mp=Math.min(mpMax(s),s.mp+9)
 return true
}
export const wares=s=>[
 ['星のポーション','HPを43、MPを9回復',20,s.potions>=12,'bottle'],
 ['杖の強化 ＋'+Math.min(s.wand+1,3),'魔法の威力が4上がる',45+s.wand*45,s.wand>=3,'staff'],
 ['月織りのマント','最大HPが20上がる',80,s.coat,'shield']
]
export function buy(s,i){
 const sale=wares(s)[i]
 if(!sale||sale[3]||s.gold<sale[2])return false
 s.gold-=sale[2]
 if(i===0)s.potions++
 if(i===1)s.wand++
 if(i===2){s.coat=true;s.hp+=20}
 return true
}
export function encounter(s,id,challenge=false){
 const e=enemies[id],n=challenge?s.rank+1:0
 s.b={id,hp:e.hp+65*n,max:e.hp+65*n,turn:1,tier:n}
}
export function intent(s){
 const {id,turn,hp,max,tier}=s.b,enemy=enemies[id]
 const enraged=id===11&&2*hp<=max
 const big=enraged?turn%2===0:turn%3===0
 const weak=id===0?s.starter:id===11?(turn+1)%3:enemy.weak
 const damage=Math.ceil((enemy.power+tier*3+(enraged?2:0))*(big?2.25:1))
 return {weak,big,damage,name:big?enemy.skill:enraged?'竜の怒り':'こうげき'}
}
export function preview(s,act){
 const {weak,damage}=intent(s)
 const magic=Number.isInteger(act)&&act>=0&&act<3
 let hit=0,back=damage,bonus=false
 if(magic){
  bonus=weak===act
  hit=Math.round(([17,12,13][act]+(level(s)-1)*2+4*s.wand+(act===s.starter?3:0))*(bonus?1.65:1))
  if(act===1)back=Math.ceil(back/2)
 }
 if(act===3)back=Math.ceil(damage/5)
 if(act===5)hit=44+level(s)*6+5*s.wand
 return {hit,bonus,back:hit>=s.b.hp?0:back}
}
export function canAct(s,act){
 if(!s.b||!s.hp||s.b.hp<=0)return false
 if(act<3)return known(s).includes(act)&&s.mp>=cost(s,act)
 if(act===3)return true
 if(act===4)return s.potions>0&&(s.hp<hpMax(s)||s.mp<mpMax(s))
 return act===5&&s.charge>=4
}
export function cast(s,act){
 if(!canAct(s,act))return null
 const info=preview(s,act)
 if(act<3){
  s.mp-=cost(s,act)
  s.charge=Math.min(4,s.charge+(info.bonus?2:1))
  if(act===2)s.hp=Math.min(hpMax(s),s.hp+8)
 }else if(act===3){
  s.mp=Math.min(mpMax(s),s.mp+7)
  s.charge=Math.min(4,s.charge+1)
 }else if(act===4)drink(s)
 else{s.charge=0;s.mp=Math.min(mpMax(s),s.mp+4)}
 s.b.hp=Math.max(0,s.b.hp-info.hit)
 s.hp=Math.max(0,s.hp-info.back)
 s.b.turn++
 return info
}
export function victory(s){
 if(!s.b||s.b.hp>0||s.hp<=0)return null
 const {id,tier}=s.b,enemy=enemies[id]
 const prev=level(s),book=known(s)
 if(tier)s.rank=tier
 if(!s.won.includes(id))s.won.push(id)
 s.b=null
 s.xp+=enemy.xp;s.gold+=enemy.gold
 if(prev!==level(s)||enemy.boss)heal(s)
 else{s.hp=Math.min(hpMax(s),s.hp+16);s.mp=Math.min(mpMax(s),s.mp+6)}
 return {enemy,up:level(s)>prev,learn:known(s).find(i=>!book.includes(i)),tier}
}
export function exitBattle(s){s.b=null;heal(s)}
export function openChest(s){
 if(s.chests.includes(s.area))return
 s.chests.push(s.area)
 const gold=[25,35,50,75][s.area]
 s.gold+=gold
 let reward=gold+' G'
 if(s.potions<12){s.potions++;reward+=' と 星のポーション ×1'}
 return reward
}
export const seals=s=>s.won.filter(id=>id>0&&id>=s.area*4-4&&id<s.area*4-1).length
export function lock(s,id){
 if(id===3&&seals(s)<2)return '森の魔物を2体倒すと、巨兵の封印が解けるよ。'
 if(id===7&&!s.puzzle)return '神殿の石碑に刻まれた、3つの魔法の謎を解こう。'
 if((id===7||id===11)&&seals(s)<2)return 'まわりの魔物をあと'+(2-seals(s))+'体倒すと、結界が消えるよ。'
 return ''
}
export function valid(s){
 const nat=n=>Number.isSafeInteger(n)&&n>=0
 const list=(l,max)=>Array.isArray(l)&&l.every(i=>nat(i)&&i<max)&&new Set(l).size===l.length
 return s?.v===1&&list(s.won,12)&&list(s.chests,4)&&nat(s.area)&&s.area<=unlocked(s)
  &&Number.isInteger(s.starter)&&s.starter>=-1&&s.starter<=2&&['','星送り','道しるべ'].includes(s.ending)
  &&[s.hp,s.mp,s.charge,s.rank,s.potions,s.gold,s.wand,s.xp].every(nat)
  &&s.wand<=3&&s.charge<=4&&s.hp<=hpMax(s)&&s.mp<=mpMax(s)
  &&(!s.b||[s.b.id,s.b.turn,s.b.hp,s.b.max,s.b.tier].every(nat)&&s.b.id<12&&s.b.max>0&&s.b.turn>0)
}
