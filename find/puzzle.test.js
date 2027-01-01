import { test } from 'node:test'
import assert from 'node:assert/strict'
import { board, hit, fromScreen, toScreen, cameraAt, format, dayKey } from './puzzle.js'
import { worlds } from './worlds.js'

test('Daily rounds use midnight Japan time and shared rounds reproduce the same puzzle',()=>{
  assert.equal(dayKey(Date.parse('2027-01-01T14:59:59Z')),'20270101')
  assert.equal(dayKey(Date.parse('2027-01-01T15:00:00Z')),'20270102')
  assert.equal(format(129345),'02:09.3')
  for(let stage=0;stage<worlds.length;stage++){
    for(const seed of [20270101,42,4294967295]) assert.deepEqual(board(seed,stage),board(Number(String(seed)),stage))
  }
})

test('Each board has one fully visible target, separated from lookalikes, in a different pose per stage',()=>{
  for(let seed=1;seed<=2500;seed++){
    const ids=new Set()
    for(let i=0;i<worlds.length;i++){
      const {people,map,target}=board(seed,i)
      ids.add(target.id)
      assert.equal(people.length,map.count)
      assert.equal(people.filter(p=>p.id<6).length,1)
      assert.equal(people.filter(p=>[24,25,26,27,31].includes(p.id)).length,map.doubles)
      for(const p of people){
        assert(Number.isInteger(p.id)&&p.id>=0&&p.id<36)
        assert(Math.min(p.x,p.y,1000-p.x,1000-p.y)>map.size/2)
        assert(p===target||Math.hypot(p.x-target.x,p.y-target.y)>map.size*1.2)
      }
    }
    assert.equal(ids.size,6)
  }
})

test('Tap coordinates follow the camera through zoom, pan and edge clamping',()=>{
  for(let seed=1;seed<=130;seed++){
    for(let i=0;i<worlds.length;i++){
      const layout=board(seed,i)
      for(const z of [1,1.75,3,6]){
        const {x,y}=layout.target
        const cam=cameraAt(z,[x,y],[.24,.65])
        for(const p of layout.people){
          const pixel=toScreen(cam,p.x,p.y)
          const [wx,wy]=fromScreen(cam,...pixel)
          assert(Math.hypot(wx-p.x,wy-p.y)<1e-9)
          for(const side of [310,393,850])assert.equal(hit(layout,cam,side,...pixel),p===layout.target)
        }
      }
    }
  }
})
