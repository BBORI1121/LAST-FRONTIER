import {guns} from '../weapons/data'
import {gearKinds,type Item} from './kit'

const names = {
  ammo:'공용 탄약', meds:'구급상자', smoke:'연막탄',
  helmet:'헬멧', armor:'방탄복', bag:'배낭', scope:'조준경', grip:'손잡이'
}
export function title(item:Item){
  if(item.kind==='gun')return guns[item.index].name
  return names[item.kind] + ('tier' in item?' Lv.'+item.tier:' ×'+item.amount)
}
export function describe(item:Item){
  if(item.kind==='gun'){
    const gun=guns[item.index]
    return gun.type+' · 공격력 '+gun.damage+(item.index===4?' × 8':'')+' · 탄창 '+item.rounds+'/'+gun.capacity+' · 유효 거리 '+gun.range+' m'
  }
  if('amount' in item)return {
    ammo:'모든 무기의 예비 탄약 · R 재장전 · 발당 무게 1',
    meds:'H 사용 · 3초 후 체력 55 회복 · 개당 무게 15',
    smoke:'G 투척 · 연막을 펼쳐 시야를 가립니다 · 개당 무게 10'
  }[item.kind]
  const durability=' · 내구도 '+Math.ceil(item.durability??100)
  return {
    helmet:'머리 피해를 줄입니다'+durability,
    armor:'몸통 피해를 줄입니다'+durability,
    bag:'휴대 한도가 '+item.tier*70+' 증가합니다.',
    scope:'조준 시 시야를 확대합니다.',
    grip:'탄퍼짐을 '+item.tier*9+'% 줄입니다.'
  }[item.kind]
}
export function bundle(random:()=>number=Math.random){
  const tier=1+Math.floor(random()**1.7*3)
  const kind=gearKinds[Math.floor(random()*gearKinds.length)]
  const supplies:Item[]=[]
  if(random()<.35){
    const index=1+Math.floor(random()*4)
    supplies.push({kind:'gun',index,rounds:guns[index].capacity})
  }else{
    supplies.push({kind,tier,durability:kind==='helmet'||kind==='armor'?[0,45,70,100][tier]:undefined})
  }
  const extra=random()
  if(extra<.45)supplies.push({kind:'ammo',amount:15+15*Math.floor(3*random())})
  else if(extra<.8)supplies.push({kind:'meds',amount:1})
  else supplies.push({kind:'smoke',amount:1})
  return supplies
}
