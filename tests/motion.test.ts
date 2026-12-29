import test from 'node:test'
import {strict as assert} from 'node:assert'
import {Motion} from '../src/player/motion'
import {Level,initRapier} from '../src/physics/level'
import {heightAt} from '../src/world/terrain'
test('문이 닫히면 멈추고 열린 뒤 통과한다',async()=>{
  await initRapier()
  const p=new Motion(),o={x:0,y:heightAt(0,0)+1,z:-3,w:3,h:2,d:.15}
  const level=new Level([o])
  const walk=()=>{for(let i=0;i<60;i++)p.step(1/60,new Set(['KeyW']),level)}
  walk()
  assert.ok(p.pos.z>-2.7&&p.pos.z<-2.4)
  level.toggle({x:0,z:-3,open:false,obstacle:o,toggle(){this.open=true}})
  walk()
  assert.ok(p.pos.z<-6)
  level.dispose()
})
