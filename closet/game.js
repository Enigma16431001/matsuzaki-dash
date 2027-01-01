export const wardrobe=[
 {name:'トップス',icon:'tee',items:['マツザキダウン','Mスタジャン','ゆったりパーカー','黒のスーツ','アロハシャツ','猫スウェット','10番ユニフォーム','波柄の甚平']},
 {name:'ボトムス',icon:'pants',items:['カーゴパンツ','ブルーデニム','ラインジャージ','スラックス','ハーフパンツ','白のワイドパンツ','ゲームパンツ','甚平パンツ']},
 {name:'くつ',icon:'shoe',items:['トレイルシューズ','ハイカット','黄のスニーカー','革靴','サンダル','ピンクスニーカー','スパイク','下駄']},
 {name:'ぼうし',icon:'cap',items:['Mキャップ','ニット帽','麦わら帽子','猫耳','シルクハット','ねじり鉢巻','ヘッドホン','王冠']},
 {name:'持ち物',icon:'bag',items:['銀のバッグ','革のかばん','スポーツバッグ','かごバッグ','ちょうちん','猫バッグ','レコードバッグ','旅のトランク']},
 {name:'背景',icon:'scene',items:['マイルーム','商店街','南のビーチ','花火の夜','紅葉のカフェ','スタジアム','ピーチソーダ','星空スタジオ']}
]
export const colors=['オリジナル','ローズ','ハニー','ミント','ブルー','ラベンダー']
export const swatches=['','#fc6983','#ffc235','#25c499','#4988ed','#ab73e6']
// Conditions refer to garment IDs, so any color can be used.
const one=(text,k,...choices)=>[text,look=>choices.includes(look[k])]
const either=(text,hat,item)=>[text,look=>look[3]===hat||look[4]===item]
export const themes=[
 {name:'マツザキダッシュ',scene:1,rules:[one('おなじみのダウン',0,0),one('ポケットの多いパンツ',1,0),one('キラキラの銀のバッグ',4,0)]},
 {name:'商店街でレコード巡り',scene:1,rules:[one('スタジャンかパーカー',0,1,2),one('ゆったりデニム',1,1),either('音楽にまつわる小物',6,6)]},
 {name:'南の島でバカンス',scene:2,rules:[one('花柄のシャツ',0,4),one('涼しいハーフパンツ',1,4,6),either('麦わら帽子か、かごバッグ',2,3)]},
 {name:'夏祭りの夜',scene:3,rules:[one('波模様の上着',0,7),one('カランと鳴る履き物',2,7),either('鉢巻か、ちょうちん',5,4)]},
 {name:'紅葉カフェでひと休み',scene:4,rules:[one('暖かい長袖のトップス',0,0,1,2,5),one('白いワイドパンツ',1,5),one('暖かいニット帽',3,1)]},
 {name:'スタジアムの主役',scene:5,rules:[one('エースの背番号',0,6),one('ジャージかゲームパンツ',1,2,6),one('芝生で走れるくつ',2,6)]},
 {name:'おうちで猫ざんまい',scene:0,rules:[one('胸元に白い猫',0,5),one('頭にも猫',3,3),one('手元にも猫',4,5)]},
 {name:'マツザキ国王の即位式',scene:7,rules:[one('ネクタイのある服',0,3),one('ピカピカの革靴',2,3),one('王の証を頭に',3,7)]}
]
// Slots 0–5 are the garment and location IDs. 6–10 store their colorways.
export const initial=[0,0,0,-1,0,0,0,0,0,0,0]
export const canRemove=k=>k===3||k===4
export const validLook=look=>Array.isArray(look)&&look.length===11&&Array.from(look).every((x,k)=>Number.isInteger(x)&&x>=(canRemove(k)?-1:0)&&x<(k<6?wardrobe[k].items.length:colors.length))
export const judge=(theme,look)=>themes[theme]?.rules.map(([,ok])=>ok(look))??[]
export const score=(theme,look)=>judge(theme,look).filter(Boolean).length
export function equip(look,slot,id){
 const next=[...look]
 next[slot]=canRemove(slot)&&next[slot]===id?-1:id
 if(slot<5&&next[slot]!==look[slot])next[slot+6]=0
 return next
}
export function randomStyle(look,rand=Math.random){
 const next=look.slice()
 for(let k=0;k<5;k++){
  const n=canRemove(k)?9:8
  next[k]=Math.floor(rand()*n)-(n===9?1:0)
  next[k+6]=0
 }
 if(next.slice(0,5).every((v,i)=>v===look[i]))next[0]=(look[0]+1)%8
 return next
}
export function history(look){
 const stack=[look.slice()]
 let i=0
 return {
  get look(){return stack[i]},
  get back(){return i>0},
  get forward(){return i+1<stack.length},
  move(delta){if(stack[i+delta])i+=delta;return stack[i]},
  push(next){
   if(!validLook(next)||next.every((n,j)=>n===stack[i][j]))return false
   stack.splice(i+1);stack.push(next.slice())
   if(stack.length>81)stack.shift()
   i=stack.length-1
   return true
  }
 }
}
export const record=(records,theme,look)=>records.map((v,i)=>i===theme?Math.max(v,score(i,look)):v)
export function loadState(text){
 let raw
 try{raw=JSON.parse(text)}catch{}
 const albums=Array.isArray(raw?.album)?raw.album.filter(f=>validLook(f?.look)&&Number.isFinite(f.time)&&Number.isInteger(f.theme)&&f.theme>=-1&&f.theme<themes.length):[]
 return {look:validLook(raw?.look)?raw.look:initial.slice(),album:albums.slice(0,50),
  records:themes.map((_,i)=>[1,2,3].includes(raw?.records?.[i])?raw.records[i]:0),
  muted:raw?.muted===true,theme:Number.isInteger(raw?.theme)&&themes[raw.theme]?raw.theme:-1}
}
