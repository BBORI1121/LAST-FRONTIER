import * as T from 'three'
import { arm, helmet, leg, vest } from './armor'
import { createRifle } from './equipment'

export { createRifle }
export interface OperatorPose {
  time:number
  speed:number
  stance:'stand' | 'crouch' | 'prone'
  air:boolean
  aim:boolean
  kick:number
  reload:number
  lean:number
  pitch:number
  dead:number
  hit?:number
  pickup?:number
}

const down=new T.Vector3(0,-1,0)
const {clamp,lerp,damp}=T.MathUtils
const segment=new T.Vector3(), dir=new T.Vector3(), bend=new T.Vector3(), joint=new T.Vector3()

// 두 뼈의 교점은 어깨와 손을 축으로 하는 원이다. 팔꿈치가 접힐 쪽으로 투영한다.
function poseChain(upper:T.Mesh,lower:T.Mesh,from:T.Vector3,to:T.Vector3,pole:T.Vector3,a:number,b:number) {
  dir.subVectors(to,from)
  const distance=Math.max(dir.length(),.001)
  dir.divideScalar(distance)
  const d=clamp(distance,Math.abs(a-b)+.001,a+b)
  const axis=(a*a-b*b+d*d)/(2*d)
  const radius=Math.sqrt(Math.max(0,a*a-axis*axis))
  bend.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  joint.copy(from).addScaledVector(dir,axis*distance/d).addScaledVector(bend,radius)
  upper.position.copy(from)
  upper.quaternion.setFromUnitVectors(down,segment.subVectors(joint,from).normalize())
  upper.scale.y=Math.max(1,distance/d)
  lower.position.copy(joint)
  lower.quaternion.setFromUnitVectors(down,segment.subVectors(to,joint).normalize())
  lower.scale.y=upper.scale.y
}

export function createOperator(accent:string,simple=false) {
  const root=new T.Group(), body=new T.Group(), chest=new T.Group(), head=new T.Group()
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.09})
  root.add(body)
  body.add(chest)
  chest.add(head)
  vest(accent,simple).build(chest,cloth)
  helmet(head,accent,simple,cloth)
  const {gun,muzzle,grip}=createRifle(accent,simple)
  body.add(gun)
  const limbs=[-1,1].map(s=>{
    const legs=leg(s,simple),arms=arm(s,accent,simple)
    return {s,thigh:legs.upper.build(body,cloth), shin:legs.lower.build(body,cloth),boot:legs.boot.build(body,cloth),
      sleeve:arms.upper.build(body,cloth),forearm:arms.lower.build(body,cloth),glove:arms.glove.build(body,cloth)}
  })

  let last=0, air=false, landing=0, stride=0, crouch=0, prone=0, ads=0, lean=0, speed=0, jump=0
  let fireUntil=-1
  const start=new T.Vector3(),target=new T.Vector3(),pole=new T.Vector3(),offset=new T.Vector3()
  function update(state:OperatorPose) {
    const {time,pitch,kick,dead}=state
    const dt=clamp(time-last,0,.1)
    last=time
    const reload=Math.sin(Math.PI*state.reload)
    if(air && !state.air) landing=1
    air=state.air
    landing=Math.max(0,landing-dt*4.5)
    const pickup=Math.sin(Math.PI*(state.pickup??0)), hit=state.hit??0
    jump=damp(jump,air?1:0,18,dt)
    speed=damp(speed,state.speed,17,dt)
    crouch=damp(crouch,state.stance==='crouch'?1:0,13,dt)
    prone=damp(prone,state.stance==='prone'?1:0,10,dt)
    lean=damp(lean,state.lean,17,dt)
    // 비조준 사격 시에도 짧게 견착 자세를 유지해 총구 방향을 맞춘다.
    if(kick>.05) fireUntil=time+.38
    ads=time<fireUntil ? 1 : damp(ads,state.aim?1:0,18,dt)
    const gait=clamp(speed/2,0,1)*(1-jump)*(1-dead)
    const run=clamp((speed-3.4)/3,0,1)*gait*(1-ads)
    stride+=dt*(5.9+speed*1.24)
    const breathe=Math.sin(time*2.4)*.005*(1-gait)
    const bob=Math.sin(stride*2-.95)*gait
    const sway=Math.sin(stride)*gait*(1-prone)
    const bow=.04+.14*run+.18*crouch+.37*pickup+.12*landing+.075*jump
    const bendAngle=lerp(lerp(-bow,-1.39,prone),1.55,dead)
    const hipHeight=lerp(lerp(.939-.344*crouch-.058*gait-.082*landing-.09*jump-.14*pickup+.03*bob,.193+.01*bob,prone),.174,dead)
    body.position.set(.022*sway,hipHeight,0)
    chest.rotation.set(bendAngle+kick*.044+hit*.16,(-.23-.067*sway-.14*ads)*(1-prone),-.33*lean+.034*sway+hit*.11,'ZXY')
    chest.position.y=breathe
    head.position.set(.066*ads,.554,.003-.058*ads)
    head.rotation.set(-bendAngle*(1-dead)+clamp(pitch,-.85,.93)*.68,-chest.rotation.y+.037*Math.sin(time*1.3)*(1-ads),-.13*ads,'YXZ')

    // 총기 무게중심을 어깨에서 회전시킨 뒤 두 손의 위치를 역으로 계산한다.
    const focus=Math.max(ads,prone)
    const aimPitch=clamp(pitch,-1.38,1.38)
    gun.rotation.set(lerp(-.48-.29*run+.021*bob+aimPitch*.64,aimPitch,focus)+.12*kick+reload*.32+dead*.91,
      lerp(.876-.06*sway,.014,focus)+.43*reload,-.07-.72*reload-.17*lean+.035*sway,'YXZ')
    gun.position.set(lerp(.158,.102,focus),.486+.027*focus,-.125+.09*focus).applyQuaternion(chest.quaternion)
    gun.position.add(chest.position)
    gun.position.x+=.055*focus
    gun.position.y+=.024*prone-.026*focus
    gun.position.add(offset.set(0,-.091+.115*focus,-.324+kick*.06).applyQuaternion(gun.quaternion))
    gun.position.z-=.075*(1-focus)
    for(const {s,thigh,shin,boot,sleeve,forearm,glove} of limbs) {
      const step=Math.cos(stride)*gait*s
      const lift=Math.max(0,Math.sin(stride)*s)*gait
      const spread=.135+.08*crouch+.119*prone+.041*dead
      const travel=(.298+.139*run-.127*crouch)*step-s*.073*(1-gait)
      start.set(s*.093,0,0)
      target.set(s*spread-body.position.x, .116+.111*prone-hipHeight+lift*(.105+.099*run)*(1-prone)+jump*(.126+.076*s),
        lerp(lerp(travel+.15*jump*s,.787+.092*step,prone),-.775,dead))
      pole.set(s*(.23+crouch*.47+.63*prone),-.48*prone+.17*dead,-1+prone)
      poseChain(thigh,shin,start,target,pole,.429,.41)
      boot.position.copy(target)
      boot.rotation.set(-.38*jump-.53*lift-prone*1.14+dead*1.19,-s*(.14+.41*crouch),s*.29*dead)
      start.set(s*.231,.453,-.002).applyQuaternion(chest.quaternion).add(chest.position)
      if(s===1) target.set(0,0,0)
      else target.copy(grip.position).lerp(offset.set(0,-.077,-.123),reload)
      target.applyQuaternion(gun.quaternion).add(gun.position)
      if(!gun.visible) target.set(s*.5,.838,-.23)
      pole.set(s*(.64+.49*prone),-1+.43*prone,.62)
      poseChain(sleeve,forearm,start,target,pole,.303,.298)
      glove.position.copy(target)
      glove.quaternion.copy(gun.quaternion)
    }
  }
  update({time:0,speed:0,stance:'stand',air:false,aim:false,kick:0,reload:0,lean:0,pitch:0,dead:0})
  return {root,gun,muzzle,grip,update}
}
