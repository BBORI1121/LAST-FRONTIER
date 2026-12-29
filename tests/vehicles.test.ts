import test from 'node:test'
import {strict as assert} from 'node:assert'
import {PerspectiveCamera,Scene,Vector3} from 'three'
import {initRapier,Level} from '../src/physics/level'
import {Motion} from '../src/player/motion'
import {Fleet} from '../src/vehicles/fleet'
import {heightAt} from '../src/world/terrain'

test('다섯 종류의 차량 탑승·가속·제동·하차와 주차 충돌체 정리',async()=>{
  await initRapier()
  const scene=new Scene(),level=new Level([]),fleet=new Fleet(scene,level,[])
  const p=new Motion(),camera=new PerspectiveCamera()
  assert.equal(fleet.interact(p),false)
  for(const [x,z,name] of [
    [.5,6,'테라 SUV'],[-3.7,-24,'바이크'],[2,-68,'보트'],[209,-145,'벡터 S'],[-154,179,'버기']
  ] as const){
    p.pos.set(x,heightAt(x,z),z)
    assert.ok(fleet.hint(p).includes(name),name)
    assert.ok(fleet.interact(p))
    assert.ok(fleet.driving)
    const start=p.pos.clone()
    const keys=new Set(['KeyW','KeyA'])
    for(let i=1;i<=40;i++){
      fleet.step(1/60,keys,p)
      fleet.frame(p,i/60,1/60,camera)
    }
    assert.ok(p.pos.z<start.z-.64,name)
    assert.ok(p.pos.x<start.x)
    assert.ok(camera.position.toArray().every(Number.isFinite))
    const brake=new Set(['Space'])
    for(let i=0;i<45;i++)fleet.step(1/60,brake,p)
    assert.match(fleet.hint(p),/하차　0 km/)
    assert.ok(fleet.interact(p))
    assert.ok(!fleet.driving)
  }
  fleet.dispose()
  assert.equal(scene.children.length,0)
  const hit=level.ray(new Vector3(.5,3,6),new Vector3(1,0,0),4,false)
  assert.equal(hit,4)
  level.dispose()
})

test('운전 중 장애물 앞에서 정지하고 충격으로 내구도가 감소한다',async()=>{
  await initRapier()
  const blocks=[{x:2.5,y:4,z:-3,w:8,d:.2,h:5}]
  const level=new Level(blocks),fleet=new Fleet(new Scene(),level,blocks)
  const p=new Motion()
  p.pos.set(.5,heightAt(.5,6),6)
  assert.ok(level.ray(new Vector3(.5,3,6),new Vector3(1,0,0),4,false)<1.4)
  fleet.interact(p)
  const keys=new Set(['KeyW'])
  for(let i=0;i<180;i++)fleet.step(1/60,keys,p)
  assert.ok(p.pos.z<-.3&&p.pos.z>-.7)
  assert.doesNotMatch(fleet.hint(p),/내구도 100%/)
  fleet.dispose();level.dispose()
})

test('벽 너머에서는 F키로 차량에 탑승하지 못한다',async()=>{
  await initRapier()
  const blocks=[{x:1,y:3.5,z:6,w:.12,d:5,h:2.2}]
  const level=new Level(blocks),fleet=new Fleet(new Scene(),level,blocks)
  const p=new Motion()
  p.pos.set(.5,heightAt(.5,6),6)
  assert.equal(fleet.hint(p),'')
  assert.equal(fleet.interact(p),false)
  fleet.dispose();level.dispose()
})
