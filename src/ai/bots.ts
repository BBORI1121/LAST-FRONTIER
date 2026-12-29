import {Vector3} from 'three'
import type {Level} from '../physics/level'
import type {Door} from '../world/island'
import {heightAt, randomSeed} from '../world/terrain'
import {Navigation,type Point} from './navigation'

export interface Agent {
  id:number
  pos:Vector3
  hp:number
  yaw:number
  speed:number
  air:boolean
  eye:number
  aim:boolean
  meds:number
}
type Zone=Point&{r:number}
type Fire=(bot:Agent,dir:Vector3)=>void
type Mode='land'|'search'|'loot'|'move'|'alert'|'fight'|'cover'|'heal'|'retreat'|'zone'
const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2
const point=(x:number,z:number)=>({x,z})
const clamp=(x:number)=>Math.max(-497,Math.min(497,x))
const tau=Math.PI*2

class Brain {
  mode:Mode='land'
  focus=-1
  goal?:Point
  path:Point[]=[]
  ping?:Point
  quietUntil=0
  shotAt=0
  thinkAt=0
  moveAt=0
  waitUntil=0
  healUntil=0
  coverUntil=0
  coverAgain=0
  waryUntil=0
  alertUntil=0
  lootAgain=0
  health=100
  vy=0
  timer=0
  lastWalk:Point
  checkAt=0
  pathAfter=0
  readonly nerve:number
  readonly pace:number
  readonly precision:number
  constructor(public actor:Agent,rnd:()=>number){
    this.lastWalk=point(actor.pos.x,actor.pos.z)
    this.health=actor.hp
    this.nerve=rnd()
    this.pace=1.85+rnd()*1.15
    this.precision=.86+rnd()*.34
  }
  plan(mode:Mode,goal?:Point){
    if(!goal || !this.goal || dist2(this.goal,goal)>2.25 || mode!==this.mode){
      this.path.length=0
      this.pathAfter=0
    }
    this.mode=mode
    this.goal=goal
  }
}

export class Bots {
  obscured?:(a:Vector3,b:Vector3)=>boolean
  private readonly targetEye=new Vector3()
  private readonly minds=new Map<number,Brain>()
  private readonly nav:Navigation
  private readonly rnd:()=>number
  private readonly difficulty:number
  private now=0
  private readonly eye=new Vector3()
  private readonly dir=new Vector3()
  constructor(private level:Level,private doors:Door[],difficulty:number,seed=Math.random()*4294967296){
    this.nav=new Navigation(level.walls.keys(),doors)
    this.difficulty=Math.min(2,Math.max(0,Math.round(difficulty)))
    this.rnd=randomSeed(seed)
  }
  state(id:number):Mode|undefined{return this.minds.get(id)?.mode}

  // 소리로는 실시간 좌표나 표적 ID를 전달하지 않는다. 기억한 대략적인 방향을 살펴볼 뿐이다.
  hear(pos:Point,sourceId:number,radius=100){
    for(const m of this.minds.values()){
      const a=m.actor
      if(a.id===sourceId||a.hp<=0||a.air||m.focus!==-1||dist2(a.pos,pos)>radius**2)continue
      this.listen(m,pos,Math.max(3,Math.sqrt(dist2(a.pos,pos))*.16))
    }
  }
  private listen(m:Brain,p:Point,error:number){
    if(this.now<m.quietUntil)return
    m.ping=point(p.x+(this.rnd()-.5)*error,p.z+(this.rnd()-.5)*error)
    m.alertUntil=this.now+2+this.rnd()*3
    m.quietUntil=this.now+1.2
  }
  private sight(a:Agent,b:Agent){
    this.eye.copy(a.pos);this.eye.y+=a.eye
    this.targetEye.copy(b.pos);this.targetEye.y+=b.eye*.77
    if(this.obscured?.(this.eye,this.targetEye))return false
    this.dir.subVectors(this.targetEye,this.eye)
    const d=this.dir.length()
    return d>.05 && this.level.ray(this.eye,this.dir.normalize(),d)>=d-.025
  }
  private observe(m:Brain,actors:Agent[]){
    const a=m.actor,fx=-Math.sin(a.yaw),fz=-Math.cos(a.yaw)
    const range=(36+this.difficulty*6+17*m.nerve)
    let best=Infinity,target:Agent|undefined
    for(const b of actors){
      if(a.id===b.id || b.hp<=0 || b.air)continue
      const sq=dist2(a.pos,b.pos),tracked=b.id===m.focus
      if(b.speed>1.45 && sq<(b.speed>4?17:8)**2 && !tracked)this.listen(m,b.pos,4)
      const score=sq*(tracked?.6:1)
      if(score>=best || sq>(range+(b.speed>4?7:0))**2)continue
      const dot=fx*(b.pos.x-a.pos.x)+fz*(b.pos.z-a.pos.z)
      if(sq>4 && dot<Math.sqrt(sq)*(tracked?.1:.42))continue
      if(this.sight(a,b)){target=b;best=score}
    }
    if(target){
      if(m.focus!==target.id){
        m.shotAt=Math.max(m.shotAt,this.now+1.08-.31*this.difficulty+this.rnd()*.45)
      }
      m.focus=target.id
      m.ping=point(target.pos.x,target.pos.z)
      m.alertUntil=this.now+3.4
    }else m.focus=-1
    return target
  }

  private fire(m:Brain,target:Agent,shoot:Fire){
    const a=m.actor
    if(this.now<m.shotAt || !this.sight(a,target))return
    // 총구 축에 수직인 평면에서 조준 오차를 적용한다. 근접전에도 빗나갈 확률을 남긴다.
    const distance=Math.sqrt(dist2(a.pos,target.pos))
    const drift=(.41+.013*distance)*[1.62,1.16,.78][this.difficulty]*m.precision
    const yaw=Math.atan2(-this.dir.x,-this.dir.z)
    if(Math.cos(yaw-a.yaw)<.963)return
    const side=(this.rnd()*2-1)*drift
    const shot=this.dir.clone().multiplyScalar(distance)
    shot.x+=Math.cos(yaw)*side
    shot.z-=Math.sin(yaw)*side
    shot.y+=((this.rnd()*2-1)*.77-.13)*drift
    m.shotAt=this.now+.84-this.difficulty*.18+this.rnd()*.79
    this.hear(a.pos,a.id,72)
    shoot(a,shot.normalize())
  }
  private hide(m:Brain,b:Agent){
    const a=m.actor
    const away=Math.atan2(a.pos.z-b.pos.z,a.pos.x-b.pos.x)
    let fallback=point(a.pos.x+Math.cos(away)*9,a.pos.z+Math.sin(away)*9)
    // 피격 시에만 제한된 수의 엄폐 후보를 검사한다. 시선이 끊기는 곳을 우선 선택한다.
    this.eye.copy(b.pos);this.eye.y+=b.eye
    for(let i=0;i<12;i++){
      const angle=away+(this.rnd()-.5)*3.9,r=3+this.rnd()*8
      const x=a.pos.x+r*Math.cos(angle),z=a.pos.z+r*Math.sin(angle)
      if(!this.nav.clear(x,z))continue
      fallback=point(x,z)
      this.dir.set(x,heightAt(x,z)+1.26,z).sub(this.eye)
      const d=this.dir.length()
      if(this.level.ray(this.eye,this.dir.normalize(),d)<d-.6){
        m.plan('cover',fallback)
        return
      }
    }
    m.plan('retreat',fallback)
  }

  private combat(m:Brain,target:Agent){
    const a=m.actor
    if(a.hp<62-m.nerve*24 && this.now>=m.coverAgain){
      this.hide(m,target)
      m.coverUntil=this.now+2.8
      m.coverAgain=this.now+9
      return
    }
    if(m.mode==='fight' && this.now<m.moveAt)return
    const range=Math.sqrt(dist2(a.pos,target.pos))
    const heading=Math.atan2(target.pos.z-a.pos.z,target.pos.x-a.pos.x)
    const close=range<9, chase=range>36 && m.nerve>.52
    const angle=heading+(close?Math.PI:chase?0:(this.rnd()>.5?1:-1)*1.45)
    const r=chase?9:2+this.rnd()*4
    const x=a.pos.x+r*Math.cos(angle),z=a.pos.z+r*Math.sin(angle)
    m.moveAt=this.now+1.7+this.rnd()*2
    m.plan('fight',this.nav.clear(x,z)&&this.rnd()<.79?point(x,z):undefined)
  }
  private safe(m:Brain,zone:Zone){
    const a=m.actor
    if(m.mode==='zone' && m.goal && this.now<m.moveAt && dist2(a.pos,m.goal)>3)return
    const r=Math.max(0,Math.min(zone.r*.58,zone.r-12))
    const dir=Math.atan2(a.pos.z-zone.z,a.pos.x-zone.x)+(this.rnd()-.5)*1.25
    m.plan('zone',point(clamp(zone.x+r*Math.cos(dir)),clamp(zone.z+r*Math.sin(dir))))
    m.moveAt=this.now+4
  }
  private forage(m:Brain,loot:Point[],pick:(a:Agent)=>boolean){
    if(this.now<m.lootAgain)return false
    const a=m.actor
    let best=(47-m.nerve*12)**2,nearest:Point|undefined
    for(const p of loot){
      const d=dist2(a.pos,p)
      if(d<best){best=d;nearest=p}
    }
    if(!nearest)return false
    if(best<1.75**2){
      m.lootAgain=this.now+(pick(a)?2.8:12)
      m.waitUntil=this.now+.52
      m.plan('loot')
    }else{
      if(m.mode!=='loot')m.moveAt=this.now+18
      if(m.mode==='loot' && this.now>m.moveAt){m.lootAgain=this.now+9;return false}
      m.plan('loot',point(nearest.x,nearest.z))
    }
    return true
  }
  private roam(m:Brain,zone:Zone){
    const p=m.actor.pos
    if(m.mode==='move' && m.goal && this.now<m.moveAt && dist2(p,m.goal)>2)return
    if(m.mode==='move'){
      m.plan('search')
      m.waitUntil=this.now+1.2+this.rnd()*3
      return
    }
    if(this.now<m.waitUntil)return
    for(let i=0;i<10;i++){
      const dir=this.rnd()*tau,r=Math.min(zone.r*.7,11+this.rnd()*(23+30*m.nerve))
      const x=clamp(p.x+r*Math.cos(dir)),z=clamp(p.z+r*Math.sin(dir))
      if(!this.nav.clear(x,z) || heightAt(x,z)<.14 || (x-zone.x)**2+(z-zone.z)**2>zone.r**2)continue
      m.plan('move',point(x,z))
      m.moveAt=this.now+12+this.rnd()*13
      return
    }
    this.safe(m,zone)
  }
  private decide(m:Brain,actors:Agent[],zone:Zone,loot:Point[],shoot:Fire,pick:(a:Agent)=>boolean){
    const a=m.actor
    const hit=a.hp<m.health-.01
    m.health=a.hp
    if(hit){
      m.waryUntil=this.now+2.2
      m.healUntil=0
    }
    const enemy=this.observe(m,actors)
    const distance=Math.sqrt(dist2(zone,a.pos))
    const urgent=distance>zone.r+1.8
    const edge=distance>zone.r-Math.min(zone.r*.24,13+14*(1-m.nerve))
    // 구역 이탈, 피격 후 엄폐, 교전, 치료, 탐색 순서로 현재 상태를 갱신한다.
    if(urgent || edge && !enemy){
      m.healUntil=0
      this.safe(m,zone)
    }else if(this.now<m.coverUntil && m.goal && dist2(a.pos,m.goal)>1){
      return
    }else if(enemy){
      m.healUntil=0
      this.combat(m,enemy)
      if(m.mode==='fight')this.fire(m,enemy,shoot)
    }else if(a.meds>0 && a.hp<68 && this.now>=m.waryUntil){
      if(!m.healUntil){m.healUntil=this.now+3.4;m.plan('heal')}
      if(this.now>=m.healUntil){
        a.hp=Math.min(100,a.hp+45)
        a.meds--
        m.healUntil=0
        m.plan('search')
      }
    }else if(m.ping && this.now<m.alertUntil){
      const investigate=m.nerve>.3 && dist2(a.pos,m.ping)>8
      m.plan('alert',investigate?m.ping:undefined)
    }else if(!this.forage(m,loot,pick))this.roam(m,zone)
  }
  private walk(m:Brain,dt:number){
    const a=m.actor,p=a.pos
    if(m.goal && dist2(p,m.goal)>.6 && m.path.length===0 && this.now>=m.pathAfter){
      m.path=this.nav.route(p,m.goal)
      m.pathAfter=this.now+.75
    }
    while(m.path.length && dist2(p,m.path[m.path.length-1])<.31**2)m.path.pop()
    const waypoint=m.path[m.path.length-1]
    const focus=m.mode==='fight'||m.mode==='alert'?m.ping:waypoint
    if(focus){
      const turn=Math.atan2(p.x-focus.x,p.z-focus.z)-a.yaw
      a.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*9)
    }else if(m.mode==='search'||this.now<m.waryUntil)a.yaw+=dt*1.16
    a.aim=m.mode==='fight'||m.mode==='alert'
    let dx=0,dz=0
    if(waypoint){
      const run=m.mode==='cover'||m.mode==='retreat'||m.mode==='zone'
      const speed=run?5.85:m.mode==='fight'?1.52:m.pace
      const d=Math.hypot(waypoint.x-p.x,waypoint.z-p.z)
      const k=Math.min(1,dt*speed/d)
      dx=(waypoint.x-p.x)*k
      dz=(waypoint.z-p.z)*k
      for(const door of this.doors){
        if(!door.open && Math.abs(door.obstacle.y-p.y)<1.7 && dist2(door,p)<1.72**2){
          this.level.toggle(door)
          break
        }
      }
    }
    const x=p.x,z=p.z
    m.vy=Math.max(-25,m.vy-dt*20)
    if(this.level.move(p,dx,m.vy*dt,dz,1.78))m.vy=0
    a.speed=Math.hypot(p.x-x,p.z-z)/dt
    if(this.now>=m.checkAt){
      if(waypoint && dist2(p,m.lastWalk)<.23){
        m.path.length=0
        m.moveAt=0
        if(m.mode==='loot')m.lootAgain=this.now+4
      }
      m.lastWalk=point(p.x,p.z)
      m.checkAt=this.now+1.05
    }
  }

  step(dt:number,time:number,actors:Agent[],zone:Zone,loot:Point[],shoot:Fire,pick:(bot:Agent)=>boolean){
    if(dt<=0)return
    this.now=time
    const player=actors.find(a=>a.id===0)
    for(const a of actors){
      if(a.id===0||a.hp<=0||a.air)continue
      let m=this.minds.get(a.id)
      if(!m || m.actor!==a){
        m=new Brain(a,this.rnd)
        this.minds.set(a.id,m)
        m.thinkAt=time+this.rnd()*.24
      }
      // 시야 검사와 경로 재탐색을 여러 프레임에 분산하고, 먼 봇은 물리 갱신 주기도 낮춘다.
      if(time>=m.thinkAt){
        this.decide(m,actors,zone,loot,shoot,pick)
        m.thinkAt=time+(m.focus===-1?.25:.12)+this.rnd()*.11
      }
      m.timer+=dt
      if(!player||dist2(player.pos,a.pos)<68**2||m.timer>=.059){
        this.walk(m,m.timer)
        m.timer=0
      }
    }
  }
}
