import test from 'node:test'
import {strict as assert} from 'node:assert'
import {FogExp2,PerspectiveCamera,Scene,Vector3} from 'three'
import {randomSeed,heightAt} from '../src/world/terrain'
import {Zone,accessible,rings} from '../src/systems/zone'
import {Flight} from '../src/systems/flight'

test('안전 구역은 앞선 원 내부로 수축하며 최종 지점에 진입로가 있다',()=>{
  const obstacles=[{x:0,z:0,y:5,w:14,d:14,h:5}]
  assert.equal(accessible(0,0,obstacles),false)
  assert.equal(accessible(-450,410,obstacles),false)
  for(let i=0;i<300;i++){
    const route=rings(obstacles,randomSeed(i))
    assert.equal(route.length,8)
    for(let j=1;j<route.length;j++){
      const a=route[j-1],b=route[j]
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z)+b.r<=a.r)
    }
    const last=route[7]
    assert.ok(accessible(last.x,last.z,obstacles))
    assert.equal(last.r,0)
  }
})

test('12분간 7번 수축하고 단계별로 피해가 증가한다',()=>{
  const scene=new Scene(),zone=new Zone(scene,[])
  assert.equal(zone.phase,1)
  assert.equal(zone.countdown,110)
  const motion=new Set<number>()
  for(let second=0;second<720;second++){
    const before=zone.current.r,damage=zone.damage
    zone.step(1)
    if(zone.moving)motion.add(zone.phase)
    assert.ok(zone.current.r<=before&&zone.current.r>=zone.next.r)
    assert.ok(zone.damage>=damage)
  }
  assert.equal(motion.size,7)
  assert.equal(zone.current.r,0)
  assert.equal(zone.countdown,0)
  zone.step(10)
  assert.equal(zone.current.r,0)
  zone.dispose()
  assert.equal(scene.children.length,0)
})

function flightTest(){
  const scene=new Scene()
  scene.fog=new FogExp2(0xb4cbd5,.00435)
  const actors=Array.from({length:20},()=>({pos:new Vector3(),yaw:0,air:false}))
  const targets=actors.map((_,i)=>({x:Math.sin(i)*286,z:Math.cos(i)*286}))
  const obstacles:{x:number,y:number,z:number,w:number,h:number,d:number}[]=[]
  const flight=new Flight(scene,actors,targets,obstacles)
  const camera=new PerspectiveCamera(67,16/9,.05,1300)
  const player=actors[0]
  const keys=new Set<string>()
  function step(frames:number){
    for(let i=0;i<frames;i++)flight.step(1/60,keys)
    if(player.air){
      flight.frame(camera,-.07)
      assert.ok(camera.position.toArray().every(Number.isFinite))
    }
  }
  return {scene,actors,targets,flight,player,keys,step,obstacles}
}

test('수송기 자동 강하와 자동 낙하산, 봇 목표점 착륙, 자원 해제',()=>{
  const {scene,actors,targets,flight,player,step}=flightTest()
  assert.ok(flight.onPlane(0))
  assert.ok(actors.every(a=>a.air))
  step(60*32)
  assert.ok(!flight.onPlane(0)&&player.air)
  step(60*27)
  assert.ok(actors.every(a=>!a.air))
  for(let i=1;i<actors.length;i++){
    const {x,z}=targets[i]
    assert.deepEqual(actors[i].pos,new Vector3(x,heightAt(x,z),z))
  }
  assert.ok(scene.fog instanceof FogExp2)
  assert.equal(scene.fog.density,.00435)
  flight.dispose()
  assert.equal(scene.children.length,0)
})

test('직접 강하와 낙하산 조향, 수평 이동 후 옥상 착륙',()=>{
  const {flight,player,keys,step,obstacles}=flightTest()
  step(60*14)
  flight.key('KeyF')
  assert.match(flight.hint,/Space/)
  player.yaw=0
  flight.key('Space')
  assert.doesNotMatch(flight.hint,/Space/)
  const start=player.pos.x
  keys.add('KeyD')
  step(60*2)
  assert.ok(player.pos.x>start+10)
  keys.clear()
  step(60*3)
  const {x,z}=player.pos
  obstacles.push({x,y:77,z,w:10,d:10,h:6})
  step(60*35)
  assert.ok(!player.air)
  assert.ok(Math.abs(player.pos.y-80)<.03)
  flight.dispose()
})
