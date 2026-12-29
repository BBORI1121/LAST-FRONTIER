// 게임 데이터를 DOM과 분리해 플레이어와 봇이 같은 장비 규칙을 사용한다.
export const gearKinds = ['helmet', 'armor', 'bag', 'scope', 'grip'] as const
export type GearKind = typeof gearKinds[number]
export type Gear = {kind:GearKind, tier:number, durability?:number}
export type Firearm = {kind:'gun', index:number, rounds:number}
const unitWeight = {ammo:1, meds:15, smoke:10}
export type Stack = {kind:keyof typeof unitWeight, amount:number}
export type Item = Gear | Firearm | Stack
export type Place = 'pack' | 'worn' | 'rack'
export type Entry = {item:Item, place:Place, index:number}
export type Transfer = {ok:boolean, leftover?:Item, reason?:string}
export const reject = (reason:string):Transfer=>({ok:false,reason})
const gearWeight:Record<GearKind,number> = {helmet:16,armor:26,bag:20,scope:7,grip:5}

export class Kit {
  weapons = [0,5]
  magazines = [30,12]
  slot = 0
  ammo = 75
  meds = 1
  smoke = 1
  helmet = 0
  armor = 0
  helmetTier = 0
  armorTier = 0
  bag = 0
  scope = 0
  grip = 0
  spare:Gear[] = []

  get capacity(){ return 150+this.bag*70 }
  get load(){
    return this.ammo*unitWeight.ammo + this.meds*unitWeight.meds + this.smoke*unitWeight.smoke +
      this.spare.reduce((total,g)=>total+gearWeight[g.kind],0)
  }
  gear(kind:GearKind):Gear|undefined {
    if(!this[kind])return
    if(kind==='helmet'||kind==='armor'){
      const tier = kind==='helmet'?this.helmetTier:this.armorTier
      return {kind, tier:tier||1, durability:this[kind]}
    }
    return {kind, tier:this[kind]}
  }
  private wear(item:Gear){
    const {kind,tier} = item
    if(kind==='armor'||kind==='helmet'){
      if(kind==='armor')this.armorTier=tier
      else this.helmetTier=tier
      this[kind]=tier?(item.durability??100):0
    }else this[kind]=tier
  }
  // 착용 해제와 가방 교체는 변경 이후의 무게까지 검사한 후 원자적으로 적용한다.
  private fits(kind:GearKind, tier:number, load:number){
    return load <= (kind==='bag'?150+tier*70:this.capacity)
  }
  entries():Entry[] {
    const rows:Entry[] = this.weapons.map((id,index)=>({
      item:{kind:'gun',index:id,rounds:this.magazines[index]},place:'rack',index
    }))
    for(const kind of gearKinds){
      const item=this.gear(kind)
      if(item)rows.push({item,place:'worn',index:0})
    }
    for(const kind of Object.keys(unitWeight) as Stack['kind'][]){
      if(this[kind])rows.push({item:{kind,amount:this[kind]},place:'pack',index:0})
    }
    // 무기는 사용자가 정한 슬롯 순서를 유지하고, 가방만 종류·등급 순으로 정렬한다.
    return rows.concat(this.spare.map((item,index):Entry=>({item,place:'pack',index}))
      .sort((a,b)=>gearKinds.indexOf((a.item as Gear).kind)-gearKinds.indexOf((b.item as Gear).kind)
        ||(b.item as Gear).tier-(a.item as Gear).tier))
  }

  // F 키 안내와 실제 획득이 같은 물품을 선택하도록 미리 적용 가능 여부를 계산한다.
  quickItem(item:Item){
    if('amount' in item)return this.capacity-this.load>=unitWeight[item.kind]
    if(item.kind==='gun')return this.weapons.length<3&&!this.weapons.includes(item.index)
    const old=this.gear(item.kind)
    if(!old)return true
    if(item.durability!==undefined)return item.durability>(old.durability??100)
    return item.tier>old.tier
  }

  take(item:Item,mode:'auto'|'pack'|'wear'='auto',slot?:number):Transfer {
    if('amount' in item){
      const n = Math.min(item.amount, Math.floor((this.capacity-this.load)/unitWeight[item.kind]))
      if(n<=0)return reject('가방에 여유 공간이 없습니다.')
      this[item.kind]+=n
      return {ok:true, leftover:n<item.amount?{...item,amount:item.amount-n}:undefined}
    }
    if(item.kind==='gun'){
      if(this.weapons.includes(item.index))return reject('이미 같은 무기를 소지하고 있습니다.')
      const index=slot??(this.weapons.length<3?this.weapons.length:this.slot)
      if(index<0||index>=3||index>this.weapons.length)return reject('해당 슬롯을 사용할 수 없습니다.')
      const old=this.weapons[index]
      const leftover:Firearm|undefined=old===undefined?undefined:{kind:'gun',index:old,rounds:this.magazines[index]}
      this.weapons[index]=item.index
      this.magazines[index]=item.rounds
      this.slot=index
      return {ok:true,leftover}
    }
    const old=this.gear(item.kind)
    if(mode==='pack'){
      if(this.load+gearWeight[item.kind]>this.capacity)return reject('가방에 여유 공간이 없습니다.')
      this.spare.push(item)
      return {ok:true}
    }
    if(mode==='auto'&&!this.quickItem(item)){
      return reject('같거나 좋은 장비를 착용 중입니다. 인벤토리에서 교체하세요.')
    }
    if(!this.fits(item.kind,item.tier,this.load))return reject('가방을 교체하려면 짐을 먼저 줄이세요.')
    this.wear(item)
    return {ok:true,leftover:old}
  }
  toggle(row:Entry):Transfer {
    const {item,place,index}=row
    if(item.kind==='gun'){
      this.slot=index
      return {ok:true}
    }
    if('amount' in item)return reject('소모품은 전투 중에 사용하세요.')
    if(place==='worn'){
      if(!this.fits(item.kind,0,this.load+gearWeight[item.kind]))return reject('장비를 넣을 공간이 부족합니다.')
      this.wear({kind:item.kind,tier:0})
      this.spare.push(item)
    }else{
      const old=this.gear(item.kind)
      const weight=this.load-gearWeight[item.kind]+(old?gearWeight[item.kind]:0)
      if(!this.fits(item.kind,item.tier,weight))return reject('가방을 교체하려면 짐을 먼저 줄이세요.')
      this.spare.splice(index,1,...(old?[old]:[]))
      this.wear(item)
    }
    return {ok:true}
  }
  moveGun(from:number,to:number){
    if(from===to||from<0||to<0||from>=this.weapons.length||to>=this.weapons.length)return
    for(const items of [this.weapons,this.magazines]){
      const prev=items[from]
      items[from]=items[to]
      items[to]=prev
    }
    if(this.slot===from)this.slot=to
    else if(this.slot===to)this.slot=from
  }
  remove(row:Entry,amount?:number):Transfer {
    const {item,index,place}=row
    if('amount' in item){
      const n=amount??item.amount
      if(!Number.isInteger(n)||n<1||n>this[item.kind])return reject('버릴 수량을 확인하세요.')
      this[item.kind]-=n
      return {ok:true,leftover:{...item,amount:n}}
    }
    if(item.kind==='gun'){
      if(this.weapons.length<2)return reject('무기를 한 자루 이상 가지고 있어야 합니다.')
      this.weapons.splice(index,1)
      this.magazines.splice(index,1)
      if(this.slot>index||this.slot>=this.weapons.length)this.slot--
    }else if(place==='worn'){
      if(!this.fits(item.kind,0,this.load))return reject('가방을 버리려면 짐을 먼저 줄이세요.')
      this.wear({kind:item.kind,tier:0})
    }else this.spare.splice(index,1)
    return {ok:true,leftover:item}
  }
}
