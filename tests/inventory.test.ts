import test from 'node:test'
import {Vector3} from 'three'
import {Supplies} from '../src/inventory/supplies'
import {strict as assert} from 'node:assert'
import {Kit} from '../src/inventory/kit'
import {bundle} from '../src/inventory/items'
import {guns} from '../src/weapons/data'

test('탄약은 남은 용량만큼 챙기고 초과분을 남긴다',()=>{
  const k=new Kit()
  const available=k.capacity-k.load
  const result=k.take({kind:'ammo',amount:available+8})
  assert.ok(result.ok)
  assert.equal(k.load,k.capacity)
  assert.deepEqual(result.leftover,{kind:'ammo',amount:8})
  assert.equal(k.take({kind:'meds',amount:1}).ok,false)
  const row=k.entries().find(x=>x.item.kind==='ammo')!
  assert.equal(k.remove(row,-1).ok,false)
  assert.equal(k.remove(row,Infinity).ok,false)
  assert.equal(k.remove(row,0.5).ok,false)
  assert.deepEqual(k.remove(row,23).leftover,{kind:'ammo',amount:23})
  assert.equal(k.ammo,75+available-23)
})

test('가방을 바꾸거나 버릴 때 초과 적재를 막고 기존 장비와 수량을 보존한다',()=>{
  const k=new Kit()
  k.take({kind:'bag',tier:3})
  k.take({kind:'ammo',amount:200})
  const row=k.entries().find(x=>x.item.kind==='bag')!
  assert.equal(k.toggle(row).ok,false)
  assert.equal(k.remove(row).ok,false)
  assert.equal(k.take({kind:'bag',tier:1},'wear').ok,false)
  assert.equal(k.ammo,275)
  assert.equal(k.bag,3)
  assert.equal(k.capacity,360)
})

test('자동 착용과 수동 교체는 손상된 장비의 내구도를 복구하지 않는다',()=>{
  const k=new Kit()
  k.ammo=10
  k.take({kind:'armor',tier:1,durability:45})
  k.armor-=25
  const old=k.take({kind:'armor',tier:2,durability:70}).leftover!
  assert.deepEqual(old,{kind:'armor',tier:1,durability:20})
  assert.equal(k.take(old).ok,false)
  assert.equal(k.take(old,'pack').ok,true)
  k.toggle(k.entries().find(x=>x.place==='pack'&&x.item.kind==='armor')!)
  assert.equal(k.armorTier,1)
  assert.equal(k.armor,20)
  k.toggle(k.entries().find(x=>x.place==='worn'&&x.item.kind==='armor')!)
  assert.equal(k.armor,0)
  assert.deepEqual(k.entries().filter(r=>r.item.kind==='armor').map(r=>r.item),[
    {kind:'armor',tier:2,durability:70},old
  ])
})

test('무기를 이동하거나 교체해도 남은 탄창과 선택 슬롯이 일치한다',()=>{
  const k=new Kit()
  k.take({kind:'gun',index:3,rounds:2})
  k.moveGun(2,0)
  assert.equal(k.slot,0)
  assert.deepEqual(k.weapons,[3,5,0])
  assert.deepEqual(k.magazines,[2,12,30])
  const result=k.take({kind:'gun',index:4,rounds:7})
  assert.deepEqual(result.leftover,{kind:'gun',index:3,rounds:2})
  k.slot=2
  k.remove(k.entries()[0])
  assert.equal(k.weapons[k.slot],0)
  assert.equal(k.magazines[k.slot],30)
  k.remove(k.entries()[0])
  assert.equal(k.remove(k.entries()[0]).ok,false)
  assert.ok(k.weapons[k.slot]!==undefined)
})

test('보급품 생성 시 등급과 탄창 수량을 확인한다',()=>{
  let s=12
  const rnd=()=>((s=(1664525*s+1013904223)>>>0)/4294967296)
  const kinds=new Set<string>()
  for(let i=0;i<120;i++){
    for(const item of bundle(rnd)){
      kinds.add(item.kind)
      if('tier' in item)assert.ok(item.tier>=1&&item.tier<=3)
      if('amount' in item)assert.ok(item.amount>0)
      if(item.kind==='gun')assert.equal(item.rounds,guns[item.index].capacity)
    }
  }
  assert.equal(kinds.size,9)
})

test('벽 건너와 다른 층의 보급품은 보거나 가져올 수 없다',()=>{
  let blocked=true
  const store=new Supplies([],{ray:(_p,_dir,d)=>blocked?.1:d})
  const here=new Vector3(0,0,0)
  const bot=new Kit()
  bot.take({kind:'grip',tier:2})
  bot.ammo=bot.meds=bot.smoke=0
  store.drop(new Vector3(1,0,0),bot)
  assert.equal(store.pickup(here,store.kit),'')
  assert.equal(store.hint(here),'')
  blocked=false
  assert.equal(store.hint(new Vector3(1,3,0)),'')
  assert.match(store.hint(here),/전리품 · 손잡이/)
  assert.match(store.pickup(here,store.kit),/손잡이/)
  assert.equal(store.kit.grip,2)
  assert.equal(store.remaining[0].items.length,2)
  assert.match(store.hint(here),/Tab/)
  assert.equal(store.pickup(here,store.kit),'')
})

test('플레이어가 분할해 버린 탄약을 봇이 주우면 상자가 사라진다',()=>{
  const store=new Supplies([])
  const here=new Vector3()
  const bot=new Kit()
  const row=store.kit.entries().find(r=>r.item.kind==='ammo')!
  store.discard(here,row,17)
  assert.equal(store.kit.ammo,58)
  assert.match(store.pickup(here,bot),/17/)
  assert.equal(bot.ammo,92)
  assert.equal(store.remaining.length,0)
})
