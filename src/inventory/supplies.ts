import * as T from 'three'
import type {Level} from '../physics/level'
import {heightAt} from '../world/terrain'
import {Kit, type Item, type Entry, type Transfer, reject} from './kit'
import {bundle, title} from './items'
export type Cache = {x:number, y:number, z:number, items:Item[], fallen:boolean}
export class Supplies {
  readonly kit=new Kit()
  readonly remaining:Cache[]=[]
  constructor(spots:{x:number,z:number}[],private level?:Pick<Level,'ray'>){
    for(const {x,z} of spots){
      if(Math.random()>.16)this.remaining.push({x,y:heightAt(x,z),z,items:bundle(),fallen:false})
    }
  }
  nearby(pos:T.Vector3){
    const range=(c:Cache)=>(pos.x-c.x)**2+(pos.z-c.z)**2
    return this.remaining.filter(c=>{
      if(range(c)>2.65**2||Math.abs(c.y-pos.y)>1.55)return false
      if(!this.level)return true
      const eye=pos.clone()
      eye.y+=.78
      const dir=new T.Vector3(c.x,c.y+.32,c.z).sub(eye)
      const len=dir.length()
      return this.level.ray(eye,dir.normalize(),len,false)>=len-.02
    }).sort((a,b)=>range(a)-range(b))
  }
  hint(pos:T.Vector3){
    const caches=this.nearby(pos)
    for(const box of caches){
      const item=box.items.find(i=>this.kit.quickItem(i))
      if(item)return '[ F ]  '+(box.fallen?'전리품 · ':'')+title(item)+(box.items.length>1?' 외 '+(box.items.length-1)+'개':'')
    }
    return caches.length?'[ Tab ]  주변 물품 확인':''
  }
  take(box:Cache,item:Item,kit:Kit,mode:'auto'|'pack'|'wear',slot?:number){
    const index=box.items.indexOf(item)
    if(index<0||!this.remaining.includes(box))return reject('이미 가져간 물품입니다.')
    const result=kit.take(item,mode,slot)
    if(result.ok){
      box.items.splice(index,1)
      if(result.leftover)box.items.push(result.leftover)
      if(!box.items.length)this.remaining.splice(this.remaining.indexOf(box),1)
    }
    return result
  }
  pickup(pos:T.Vector3,kit:Kit){
    for(const box of this.nearby(pos)){
      for(const item of box.items){
        // 봇의 무한 무기 교환을 막는다. 플레이어는 슬롯이 차면 인벤토리에서 교환한다.
        if(!kit.quickItem(item))continue
        const result=this.take(box,item,kit,'auto')
        if(result.ok){
          const rest=result.leftover
          const taken='amount' in item&&rest&&'amount' in rest?{...item,amount:item.amount-rest.amount}:item
          return title(taken)+' 획득'
        }
      }
    }
    return ''
  }
  drop(pos:T.Vector3,kit:Kit){
    const items=kit.entries().map(row=>row.item)
    if(items.length)this.remaining.push({x:pos.x,y:pos.y,z:pos.z,items,fallen:true})
  }
  discard(pos:T.Vector3,row:Entry,count?:number):Transfer {
    const result=this.kit.remove(row,count)
    if(result.ok&&result.leftover){
      const here=this.nearby(pos).find(c=>!c.fallen&&Math.hypot(pos.x-c.x,pos.z-c.z)<.7)
      if(here)here.items.push(result.leftover)
      else this.remaining.push({x:pos.x,y:pos.y,z:pos.z,items:[result.leftover],fallen:false})
    }
    return result
  }
}
