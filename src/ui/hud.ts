import {label as binding} from '../config/bindings'
import {clock,profile,save,level} from '../config/profile'
import {current,type Fighter} from '../weapons/combat'
import type {Motion} from '../player/motion'
import type {Zone} from '../systems/zone'
import type {Kit} from '../inventory/kit'
import {$,icon,icons,click} from './tools'
import {panel,refresh} from './lobby'
import {fx} from '../audio/sound'

const label=(id:number)=>id?'정찰병 '+String(id).padStart(2,'0'):'나'
export class Hud{
  private until=0
  private markUntil=0
  private damageUntil=0
  private warning=0
  private killLog:{text:string,until:number}[]=[]
  constructor(){
    $('hud').innerHTML=`<div id="compass"></div><div id="alive"></div>
    <div id="aim"><i></i></div><div id="marker">×</div><div id="hint"></div>
    <div id="message"></div><div id="waypoint"></div>
    <div id="danger"></div><div id="damage"></div><div id="log"></div><div id="action"></div>
    <div id="protection"></div>
    <div id="health">${icon('heart-pulse')}<b id="hp"></b><span></span></div>
    <div id="radar"><div id="zone"></div><canvas id="mini" width="340" height="340"></canvas><div class="north">N</div></div>
    <div id="weapon"><div id="modeInfo"></div><div id="mag"></div></div>
    <div id="help"><kbd id="mapkey"></kbd> 지도　<kbd id="bagkey"></kbd> 장비　<kbd>Esc</kbd> 메뉴</div>`
    icons()
  }
  bindings(){
    $('mapkey').textContent=binding('KeyM')
    $('bagkey').textContent=binding('Tab')
  }
  say(t:number,msg:string){
    $('message').textContent=msg;this.until=t+2.75
  }
  hit(t:number,head:boolean){
    this.markUntil=t+.18;$('marker').style.color=head?'#ff792e':'white'
  }
  killed(t:number,target:Fighter,source?:Fighter){
    this.killLog.unshift({until:t+5,text:`${source?label(source.id):'안전 구역'}  ›  ${label(target.id)}`})
    if(source?.id===0)this.say(t,`${label(target.id)} 탈락   /   ${source.kills} 처치`)
  }
  damaged(t:number,yaw:number,target:Fighter,from:Fighter){
    const v=from.pos.clone().sub(target.pos)
    this.damageUntil=t+.7
    $('damage').style.transform=`translate(-50%,-50%) rotate(${Math.atan2(v.x,-v.z)+yaw}rad)`
    fx('hit')
  }
  show(t:number,p:Motion,a:Fighter,total:number,zone:Zone|undefined,hint:string){
    const k=a.kit as Kit,w=current(a)
    const dir=(Math.round(-p.yaw*180/Math.PI)%360+360)%360
    $('compass').textContent=`${['N','NE','E','SE','S','SW','W','NW'][Math.round(dir/45)%8]}   ${String(dir).padStart(3,'0')}°`
    $('hint').textContent=hint.replace(/\[ (F|M|Tab|Space|WASD) \]/g,(_,code:string)=>{
      const key=code==='Tab'||code==='Space'?binding(code):Array.from(code,c=>binding('Key'+c)).join(' ')
      return '[ '+key+' ]'
    })
    $('alive').textContent=zone?`생존  ${total}　 |　${a.kills} 처치`:'자유 탐색'
    $('hp').textContent=String(Math.ceil(a.hp));$('health').style.setProperty('--hp',a.hp+'%')
    $('protection').textContent=`헬멧 ${Math.ceil(k.helmet)}　방탄복 ${Math.ceil(k.armor)}　[${binding("KeyH")}] 구급 ${k.meds}　[${binding("KeyG")}] 연막 ${k.smoke}`
    $('weapon').hidden=$('aim').hidden=a.air
    $('modeInfo').textContent=`${w.name} · ${w.auto&&a.auto?'연사':'단발'}`
    $('mag').textContent=k.magazines[k.slot]+' / '+k.ammo
    $('action').textContent=a.healing>0?'회복  '+a.healing.toFixed(1):a.reload>0?'재장전  '+a.reload.toFixed(1):''
    $('message').hidden=this.until<t;$('marker').hidden=this.markUntil<t;$('damage').hidden=this.damageUntil<t
    this.killLog=this.killLog.filter(row=>row.until>t)
    $('log').textContent=this.killLog.slice(0,3).map(row=>row.text).join('\n')
    const ring=zone?.current
    const danger=ring&&Math.hypot(p.pos.x-ring.x,p.pos.z-ring.z)>ring.r
    $('danger').hidden=!danger
    $('danger').textContent='안전 구역으로 이동하세요'
    $('zone').textContent=zone?`${zone.phase} 단계　${zone.moving?'축소 중':'대기'}　${clock(Math.ceil(zone.countdown))}`:'베일 섬'
    if(zone&&(danger||zone.countdown<5)&&t>this.warning){
      fx('warning',0,.55);this.warning=t+4
      if(!danger)this.say(t,zone.moving?'안전 구역 축소 종료 임박':'곧 안전 구역이 줄어듭니다')
    }
  }
}

export function result(a:Fighter,time:number,rank:number,meters:number,again:()=>void,home:()=>void){
  const xp=(21-rank)*6+Math.floor(time/10)+a.kills*35+(rank===1?100:0)
  profile.matches++;profile.kills+=a.kills;profile.survival=Math.max(profile.survival,time)
  profile.best=profile.best?Math.min(profile.best,rank):rank
  profile.xp+=xp
  if(rank===1)profile.wins++
  save();refresh()
  const stats=[['처치',a.kills],['생존 시간',clock(time)],['피해량',Math.round(a.damage)],['이동 거리',Math.round(meters)+' m'],
    ['명중률',(a.shots?Math.round(a.hits/a.shots*100):0)+'%'],['경험치','+'+xp]]
  panel('MATCH REPORT   /   LV. '+level(),rank===1?'#1   최후의 생존자':`#${rank}   /   20`,
    `<div class="numbers">${stats.map(([title,value])=>`<div>${title}<strong>${value}</strong></div>`).join('')}</div>
      <button id="again" class="primary">다시 시작</button><button id="back" class="secondary">로비로 돌아가기</button>`,home)
  click('again',again);click('back',home)
}
