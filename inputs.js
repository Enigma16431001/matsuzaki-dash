// Decide which control owns each contact on pointerdown. Never infer it from
// where the pointer ends: a swipe may cross the pause button or end on it.
export function bindControls({scene,pause,running,move,stop,events=window}){
 let contact=null
 const reset=()=>{contact=null}
 function begin(e){
  if(!running()||e.isPrimary===false||e.button!==0||contact)return
  const target=e.currentTarget
  const limit=target===pause?10:Math.max(13,Math.min(34,Math.min(scene.clientWidth,scene.clientHeight)*.049))
  contact={id:e.pointerId,target,x:e.clientX,y:e.clientY,limit,used:false}
  target.setPointerCapture?.(e.pointerId)
  if(e.cancelable)e.preventDefault()
 }
 function track(e){
  const p=contact
  if(!p||p.id!==e.pointerId||p.used||!running())return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(p.target===pause){
   // A drag is not a tap, even when it returns to the same button.
   if(dx*dx+dy*dy>p.limit*p.limit)p.used=true
   return
  }
  if(Math.max(Math.abs(dx),Math.abs(dy))<p.limit)return
  p.used=true
  move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy<0?'up':'down')
 }
 function release(e){
  const p=contact
  if(!p||p.id!==e.pointerId)return
  track(e)
  reset()
  if(!running()||p.target!==pause||p.used)return
  const r=pause.getBoundingClientRect()
  if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)stop()
 }
 function cancel(e){
  if(e.pointerId===contact?.id)reset()
 }
 for(const el of [scene,pause]){
  el.addEventListener('pointerdown',begin)
  el.addEventListener('lostpointercapture',cancel)
 }
 events.addEventListener('pointermove',track)
 events.addEventListener('pointerup',release)
 events.addEventListener('pointercancel',cancel)
 // Pointer taps were handled at release. Keep native keyboard and assistive
 // activation, ignoring compatibility clicks after a touch or mouse drag.
 pause.addEventListener('click',e=>{
  if(e.detail===0&&!e.pointerType&&!contact&&running())stop()
 })
 return reset
}
