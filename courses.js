// Each row has a distance, action and recommended lane (-1 left, 0 centre, 1 right).
// A turn uses its last value as direction. Specials have a separate pickup line.
export const courses=[
 {
  name:'ネオン商店街',length:200,pace:11,quota:22,tint:'#d6ff3e',hint:'まずは3つの操作を覚えよう',
  rows:[[36,'jump',0],[65,'slide',0],[94,'block',1],[125,'single',0],[154,'jump',-1],[179,'slide',0]],
  items:[[17,'magnet',0],[76,'heart',1],[112,'shield',0]]
 },
 {
  name:'ベイ・ブリッジ',length:320,pace:12.2,quota:31,tint:'#59e8ff',hint:'車線を移り、橋の先で右折',
  rows:[[35,'block',-1],[62,'single',0],[88,'slide',1],[114,'block',0],[158,'turn',1],
   [194,'jump',0],[222,'block',-1],[249,'block',0],[275,'slide',1],[300,'jump',0]],
  items:[[16,'clock',0],[76,'pulse',1],[132,'heart',1],[205,'magnet',0],[262,'shield',1]]
 },
 {
  name:'深夜の高架下',length:430,pace:13.5,quota:42,tint:'#ffaf58',hint:'車の間にある柵を飛び越えよう',
  rows:[[40,'jump',0],[65,'slide',0],[93,'hurdle',-1],[119,'block',0],[165,'turn',-1],
   [201,'beam',0],[226,'slide',1],[253,'jump',0],[278,'single',-1],[325,'turn',1],
   [360,'block',0],[386,'hurdle',1],[411,'slide',0]],
  items:[[17,'shield',0],[81,'clock',-1],[139,'magnet',-1],[239,'heart',1],[292,'clock',1],[346,'pulse',0]]
 },
 {
  name:'夜桜参道',length:550,pace:14.8,quota:52,tint:'#ff9adc',hint:'左右に曲がる桜並木を駆け抜けよう',
  rows:[[39,'block',1],[64,'jump',0],[90,'beam',-1],[116,'block',0],[140,'slide',1],[186,'turn',-1],
   [221,'single',0],[245,'block',1],[270,'hurdle',0],[295,'slide',-1],[320,'jump',0],[366,'turn',1],
   [401,'beam',0],[425,'jump',-1],[451,'block',0],[475,'slide',1],[501,'block',0],[527,'hurdle',-1]],
  items:[[18,'heart',1],[78,'magnet',0],[156,'shield',-1],[233,'clock',1],[307,'pulse',0],[389,'heart',0],[464,'clock',1]]
 },
 {
  name:'夜明けの海岸',length:700,pace:16.4,quota:67,tint:'#ffda63',hint:'3つのカーブを抜けて朝日に向かえ',
  rows:[[44,'jump',0],[70,'beam',1],[96,'block',0],[121,'hurdle',-1],[147,'slide',0],[192,'turn',1],
   [227,'beam',0],[252,'block',-1],[278,'jump',0],[304,'hurdle',1],[330,'slide',0],[376,'turn',-1],
   [411,'hurdle',0],[436,'slide',1],[462,'block',0],[488,'beam',-1],[513,'jump',0],[559,'turn',1],
   [594,'slide',0],[620,'hurdle',-1],[646,'beam',0],[672,'jump',1]],
  items:[[18,'shield',0],[83,'magnet',0],[160,'clock',1],[239,'heart',-1],[291,'pulse',1],[350,'magnet',-1],
   [424,'clock',1],[474,'shield',0],[534,'heart',1],[606,'magnet',0]]
 }
]
export const powers={
 coin:{label:'稲妻',tip:'18個で無敵ダッシュ',color:'#ffda50'},
 shield:{label:'シールド',tip:'ミスを1回防ぐ',color:'#6fefff'},
 magnet:{label:'マグネット',tip:'6秒間、全車線の稲妻を吸い寄せる',color:'#ff7199'},
 heart:{label:'ハート',tip:'放射線との距離を10 m回復',color:'#67ffb1'},
 clock:{label:'スロー時計',tip:'4秒間、障害物の接近がゆっくりに',color:'#c997ff'},
 pulse:{label:'衝撃波',tip:'前方50 mの障害物をまとめて壊す',color:'#ffab50'}
}
export const number=id=>String(id+1).padStart(2,'0')
export const rating=game=>game.cleared?1+Number(game.hits===0)+Number(game.coins>=game.course.quota):0
export const readStars=(read)=>courses.map((_,id)=>{
 const value=Number(read('stars-'+id))
 return Number.isInteger(value)&&value>0&&value<=3?value:0
})
export function recordClear(game,stars,save){
 const id=game.stage,score=rating(game)
 if(!score||score<=stars[id])return
 stars[id]=score
 save('stars-'+id,score)
}
// Return the next uncleared stage, wrapping around when levels are played out of order.
export function nextStage(stars,from=-1){
 for(let j=1;j<=stars.length;j++){
  const index=(from+j)%stars.length
  if(!stars[index])return index
 }
 return -1
}
