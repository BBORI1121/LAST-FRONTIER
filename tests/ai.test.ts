import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Bots, type Agent } from '../src/ai/bots'
import { Level, initRapier } from '../src/physics/level'
import { heightAt, type Door, type Obstacle } from '../src/world/island'

const actor=(id:number,x=0,z=0):Agent=>({
  id,pos:new Vector3(x,heightAt(x,z),z),hp:100,yaw:0,speed:0,air:false,eye:1.67,aim:false,meds:0
})
const wall=(x:number,z:number,w:number):Obstacle=>({x,y:heightAt(x,z)+1.45,z,w,d:.2,h:2.9})
const open={x:0,z:0,r:500}
function simulate(level:Level,actors:Agent[],doors:Door[]=[]){
  const bots=new Bots(level,doors,1,17)
  const shots:Vector3[]=[]
  let t=0
  return {bots,shots,tick:(seconds:number,zone=open,loot:{x:number,z:number}[]=[],pick=()=>false)=>{
    for(let i=0;i<seconds*30;i++){
      t+=1/30
      bots.step(1/30,t,actors,zone,loot,(_,d)=>shots.push(d),pick)
    }
  }}
}

test('시야를 가린 벽 너머로 쏘지 않으며, 보이는 상대에게도 반응 시간과 조준 오차가 있다',async t=>{
  await initRapier()
  const level=new Level([wall(0,-4,80)])
  t.after(()=>level.dispose())
  const player=actor(0,0,-12),bot=actor(1)
  const sim=simulate(level,[player,bot])
  sim.tick(4)
  assert.equal(sim.shots.length,0)
  assert.equal(player.pos.z,-12)
  const clear=new Level([])
  t.after(()=>clear.dispose())
  const fight=simulate(clear,[player,actor(1)])
  fight.tick(.55)
  assert.equal(fight.shots.length,0)
  fight.tick(5)
  assert.ok(fight.shots.length>=2)
  assert.ok(fight.shots.every(d=>Math.abs(d.length()-1)<1e-6))
  assert.ok(fight.shots[0].distanceTo(fight.shots[1])>.01)
})

test('봇이 출입구를 찾아 문을 열고 방 안 물품을 수집한다',async t=>{
  await initRapier()
  const o=wall(3,-4,2)
  const door:Door={x:o.x,z:o.z,open:false,obstacle:o,toggle(){this.open=!this.open}}
  const level=new Level([wall(-4,-4,12),wall(10,-4,12),o])
  t.after(()=>level.dispose())
  const bot=actor(1)
  const sim=simulate(level,[bot],[door])
  const loot=[{x:0,z:-9}]
  sim.tick(9,open,loot,()=>!!loot.pop())
  assert.ok(door.open)
  assert.equal(loot.length,0)
})

test('공중·탈락 상태는 행동하지 않고 부상자는 치료한 뒤 구역 밖에서 복귀한다',async t=>{
  await initRapier()
  const level=new Level([])
  t.after(()=>level.dispose())
  const a=actor(1),b=actor(2),c=actor(3)
  a.hp=50;a.meds=1;b.air=true;c.hp=0
  const sim=simulate(level,[a,b,c])
  sim.tick(5)
  assert.equal(a.hp,95)
  assert.equal(a.meds,0)
  assert.equal(sim.bots.state(2),undefined)
  assert.equal(sim.bots.state(3),undefined)
  sim.tick(4,{x:20,z:0,r:8})
  assert.ok(Math.hypot(a.pos.x-20,a.pos.z)<8)
})

test('뒤에서 소리가 나면 방향을 확인하고 다른 봇과도 교전한다',async t=>{
  await initRapier()
  const level=new Level([])
  t.after(()=>level.dispose())
  const a=actor(1),b=actor(2,0,10)
  b.yaw=Math.PI
  const sim=simulate(level,[a,b])
  sim.tick(.35)
  sim.bots.hear(b.pos,b.id)
  sim.tick(.65)
  assert.equal(sim.shots.length,0)
  assert.ok(Math.abs(a.yaw)>1)
  sim.tick(4)
  assert.ok(sim.shots.length>0)
})

test('치료 중 피격되면 회복이 중단되고 약품도 남는다',async t=>{
  await initRapier()
  const level=new Level([])
  t.after(()=>level.dispose())
  const a=actor(1)
  a.hp=60;a.meds=1
  const sim=simulate(level,[a])
  sim.tick(2)
  assert.equal(sim.bots.state(1),'heal')
  a.hp-=10
  sim.tick(3)
  assert.equal(a.hp,50)
  assert.equal(a.meds,1)
})

test('연막 판정이 시선을 차단하면 공격하지 않는다',async t=>{
  await initRapier()
  const level=new Level([])
  t.after(()=>level.dispose())
  const sim=simulate(level,[actor(1),actor(0,0,-10)])
  let checks=0
  sim.bots.obscured=()=>{checks++;return true}
  sim.tick(3)
  assert.ok(checks>0)
  assert.equal(sim.shots.length,0)
})
