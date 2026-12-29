import type {Vector3} from 'three'
import type {Loot, Cache} from './loot'
import {type Entry,type Item,type Transfer,reject} from './kit'
import {describe,title} from './items'
import {panel} from '../ui/lobby'
import {$,icon,icons} from '../ui/tools'
import {fx} from '../audio/sound'
import './inventory.css'

type Row = Entry | {place:'ground', item:Item, box:Cache}
type Zone = 'ground'|'pack'|'worn'
const symbols={ammo:'layers',meds:'heart-pulse',smoke:'circle-dot',gun:'crosshair',bag:'backpack',armor:'shield',helmet:'user-round',scope:'target',grip:'sliders-horizontal'}
export function showInventory(loot:Loot,pos:Vector3,exit:()=>void){
  const k=loot.kit
  panel('INVENTORY','인벤토리','<div id="kit"></div>',exit,true)
  const host=$('kit')
  let rows:Row[]=[]
  const action=(row:Row,zone?:Zone,dest?:Row):Transfer=>{
    const slot=dest?.place==='rack' ? dest.index:undefined
    if(row.place==='ground'){
      if(zone==='ground')return reject('장비나 가방으로 옮기세요.')
      return loot.take(row.box,row.item,k,zone==='pack'?'pack':'wear',slot)
    }
    if(zone==='ground')return loot.discard(pos,row)
    if(row.place==='rack'&&slot!==undefined){
      k.moveGun(row.index,slot)
      return {ok:true}
    }
    if(zone===row.place)return reject('같은 보관 위치입니다.')
    if(row.place==='rack'&&zone==='pack')return reject('무기는 무기 슬롯에만 보관됩니다.')
    return k.toggle(row)
  }
  const apply=(result:Transfer)=>{
    if(result.ok){
      fx('loot')
      draw()
    }else $('kit-info').textContent=result.reason??''
  }
  function draw(){
    const ground:Row[]=loot.nearby(pos).flatMap(box=>box.items.map(item=>({place:'ground' as const,item,box})))
    const bag=k.entries()
    rows=[]
    function section(zone:Zone,label:string,list:Row[],empty:string){
      return `<section data-zone="${zone}"><h3>${label}</h3>${
        list.map(r=>{
          const id=rows.push(r)-1
          const {item,place}=r
          const slot=place==='rack'?`<b>${r.index+1}</b>`:''
          const active=place==='rack'&&r.index===k.slot
          const split='amount' in item && item.amount>1 && place==='pack'
          const take=place==='ground'?(item.kind==='gun'?(k.weapons.length===3?'교체':'획득'):'tier' in item?'착용':'획득'):
            place==='worn'?'해제':place==='rack'?(active?'사용 중':'선택'):'tier' in item?'착용':''
          return `<div class="kit-item ${active?'kit-active':''}" draggable="true" data-row="${id}" title="${describe(item)}">
            ${slot}${icon(symbols[item.kind])}<span>${title(item)}</span>
            ${take&& !active?`<button data-op="use">${take}</button>`:active?'<em>사용 중</em>':''}
            ${split?'<button data-op="split">분할</button>':''}
            ${place!=='ground'?'<button data-op="drop">버리기</button>':''}
          </div>`
        }).join('')||`<p>${empty}</p>`
      }</section>`
    }
    const fallen=ground.some(row=>row.place==='ground'&&row.box.fallen)
    host.innerHTML=`<div class="kit-limit">${icon('backpack')} 가방 용량 <meter min="0" max="${k.capacity}" value="${k.load}"></meter><strong>${k.load} / ${k.capacity}</strong></div>
      <div class="kit-grid">
      ${section('ground',fallen?'주변 물품 · 전리품':'주변 물품',ground,'가까이에 물품이 없습니다. 이곳으로 끌어 놓아 버릴 수 있습니다.')}
      <div>
      ${section('worn','무기 · 착용 장비',bag.filter(r=>r.place!=='pack'),'착용한 장비가 없습니다.')}
      ${section('pack','가방',bag.filter(r=>r.place==='pack'),'가방이 비어 있습니다.')}
      </div></div>
      <div id="kit-info" role="status">물품을 끌어 옮기거나 버튼을 누르세요. 무기 슬롯이 차면 현재 무기와 교체합니다.</div>
      <form id="kit-split" hidden><label>버릴 수량 <input type="number" min="1" id="kit-count" required></label><button>버리기</button><button type="button">취소</button></form>`
    icons()
    host.querySelectorAll<HTMLElement>('[data-row]').forEach(el=>{
      const row=rows[Number(el.dataset.row)]
      el.ondragstart=e=>{e.dataTransfer?.setData('application/x-frontier',el.dataset.row!)}
      el.onmouseenter=()=>{$('kit-info').textContent=title(row.item)+'　'+describe(row.item)}
      el.addEventListener('focusin',()=>{$('kit-info').textContent=describe(row.item)})
      el.onclick=e=>{
        const op=(e.target as HTMLElement).closest('button')?.dataset.op
        if(!op)return
        if(op==='use'){apply(action(row));return}
        if(row.place==='ground')return
        if(op==='drop'){apply(loot.discard(pos,row));return}
        if(!('amount' in row.item))return
        const form=$<HTMLFormElement>('kit-split')
        const amount=$<HTMLInputElement>('kit-count')
        amount.max=String(row.item.amount-1)
        amount.value=String(Math.floor(row.item.amount/2))
        form.hidden=false
        amount.focus()
        amount.select()
        form.onsubmit=e=>{e.preventDefault();apply(loot.discard(pos,row,amount.valueAsNumber))}
        form.querySelector<HTMLButtonElement>('button[type=button]')!.onclick=()=>{form.hidden=true}
      }
    })
    host.querySelectorAll<HTMLElement>('[data-zone]').forEach(zone=>{
      zone.ondragover=e=>{e.preventDefault();zone.classList.add('kit-hover')}
      zone.ondragleave=e=>{
        if(!zone.contains(e.relatedTarget as Node|null))zone.classList.remove('kit-hover')
      }
      zone.ondrop=e=>{
        e.preventDefault()
        zone.classList.remove('kit-hover')
        const id=e.dataTransfer?.getData('application/x-frontier')
        const dest=(e.target as Element).closest<HTMLElement>('[data-row]')
        if(id&&rows[+id])apply(action(rows[+id],zone.dataset.zone as Zone,dest?rows[Number(dest.dataset.row)]:undefined))
      }
    })
  }
  draw()
}
