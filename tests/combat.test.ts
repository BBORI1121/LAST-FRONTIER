import {strict as assert} from 'node:assert'
import test from 'node:test'
import {Vector3} from 'three'
import {actor,Combat} from '../src/weapons/combat'
import {initRapier,Level} from '../src/physics/level'
test('피격, 방어구, 탄창, 엄폐와 재장전',async()=>{
  await initRapier()
  const k=()=>({weapons:[0,5],magazines:[30,12],slot:0,ammo:15,armor:100,helmet:100,meds:1,scope:0,grip:0})
  for(const cover of [false,true]){
    const level=new Level(cover?[{x:0,y:4,z:-5,w:3,h:4,d:.1}]:[])
    const p=actor(0,new Vector3(0,3,0),k()),bot=actor(1,new Vector3(0,3,-9),k())
    p.aim=true
    const combat=new Combat([p,bot],level,{shot(){},damaged(){},death(){},impact(){}})
    const aim=new Vector3(0,-.06,-1)
    assert.ok(combat.shoot(p,aim))
    assert.ok(!combat.shoot(p,aim))
    for(let i=0;i<10;i++)combat.tick(1/60)
    assert.equal(bot.hp===100,cover)
    assert.equal(bot.kit.armor===100,cover)
    assert.equal(p.kit.magazines[0],29)
    combat.reload(p)
    combat.tick(3)
    assert.equal(p.kit.magazines[0],30)
    assert.equal(p.kit.ammo,14)
    level.dispose()
  }
})
