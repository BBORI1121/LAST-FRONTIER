import * as T from 'three'
import {heightAt} from '../world/terrain'
import type {Obstacle} from '../world/scenery'

export type Ring={x:number,z:number,r:number}
const stages=[
  // 반경, 대기 시간(수송기 포함), 수축 시간, 초당 피해
  [347,110,70,.35],
  [232,72,60,.7],
  [146,62,53,1.35],
  [90,52,48,2.5],
  [48,43,41,4.5],
  [20,32,34,8],
  [0,16,27,16],
] as const

/** 최종 지점과 사방의 진입로가 물, 가파른 비탈, 건물 내부와 겹치지 않도록 검사한다. */
export function accessible(x:number,z:number,obstacles:Obstacle[]){
  const y=heightAt(x,z)
  if(y<1.2)return false
  for(const radius of [3,7]){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      const sample=heightAt(x+Math.cos(a)*radius,z+Math.sin(a)*radius)
      if(sample<.7||Math.abs(y-sample)>radius*.42)return false
    }
  }
  return !obstacles.some(o=>Math.abs(o.x-x)<o.w/2+4.5&&Math.abs(o.z-z)<o.d/2+4.5)
}

function finalPoint(obstacles:Obstacle[],rand:()=>number) {
  for(let i=0;i<128;i++){
    const a=rand()*2*Math.PI,r=Math.sqrt(rand())*328
    const x=Math.cos(a)*r,z=Math.sin(a)*r
    if(accessible(x,z,obstacles))return {x,z,r:0}
  }
  // 난수열이 편중되더라도 검증하지 않은 지점을 반환하지 않는다.
  for(let i=-300;i<=300;i+=8)for(let j=-300;j<=300;j+=8){
    if(Math.hypot(i,j)<320&&accessible(i,j,obstacles))return {x:i,z:j,r:0}
  }
  throw new Error('베일 섬에 접근 가능한 최종 안전 구역이 없습니다.')
}

export function rings(obstacles:Obstacle[],rand=Math.random):Ring[]{
  const last=finalPoint(obstacles,rand)
  const first={x:last.x*.36+(rand()-.5)*58,z:last.z*.36+(rand()-.5)*58,r:stages[0][0]}
  const path:Ring[]=[{x:0,z:0,r:712},first]
  // 남은 반경만큼 이동 가능 거리를 남겨 두면 모든 후속 원이 직전 원에 포함된다.
  for(let i=1;i<stages.length-1;i++){
    const prev=path[path.length-1],r=stages[i][0]
    const t=1-r/prev.r
    const x=T.MathUtils.lerp(prev.x,last.x,t),z=T.MathUtils.lerp(prev.z,last.z,t)
    const spare=1-Math.hypot(prev.x-last.x,prev.z-last.z)/prev.r
    const shift=rand()*.8*Math.min(prev.r-r,r)*Math.max(0,spare)
    const a=rand()*2*Math.PI
    path.push({x:x+shift*Math.cos(a),z:z+shift*Math.sin(a),r})
  }
  return [...path,last]
}

function makeWall() {
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec3 wp;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 wp;
      uniform float clock;
      void main(){
        float rise=fract(.11*wp.y-.15*clock);
        float edge=1.-smoothstep(.0,.046,abs(rise-.5));
        float arc=sin(wp.x*.29+wp.z*.44+.8*sin(wp.y*.31+clock)+.14*sin(1.92*wp.y-clock*3.));
        float flash=pow(max(0.,arc),29.)*(.21+.17*sin(clock*4.+.1*wp.z));
        float fade=(1.-smoothstep(38.,123.,wp.y))*(1.-smoothstep(116.,450.,distance(cameraPosition,wp)));
        vec3 cyan=vec3(.027,.42,1.)+vec3(.5,.55,.16)*flash;
        gl_FragColor=vec4(cyan,fade*(.16+.08*edge+flash));
        #include <colorspace_fragment>
      }`
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(new T.CylinderGeometry(1,1,136,192,1,true),mat)
  mesh.renderOrder=3
  return mesh
}

export class Zone {
  private wall=makeWall()
  private elapsed=0
  private readonly route:Ring[]
  readonly current:Ring={x:0,z:0,r:712}
  phase=1
  countdown:number=stages[0][1]
  moving=false
  get damage(){return stages[this.phase-1][3]}
  get next(){return this.route[this.phase]}
  constructor(scene:T.Scene,obstacles:Obstacle[]) {
    this.route=rings(obstacles)
    scene.add(this.wall)
    this.step(0)
  }
  step(dt:number){
    this.elapsed+=dt
    let remaining=this.elapsed
    this.phase=1
    for(const [,wait,shrink] of stages) {
      if(remaining<wait+shrink || this.phase===stages.length)break
      remaining-=wait+shrink
      this.phase++
    }
    const [,wait,shrink]=stages[this.phase-1]
    this.moving=remaining>=wait
    this.countdown=Math.max(0,wait+(this.moving?shrink:0)-remaining)
    const t=T.MathUtils.smoothstep(remaining,wait,wait+shrink)
    const start=this.route[this.phase-1]
    for(const k of ['x','z','r'] as const)this.current[k]=T.MathUtils.lerp(start[k],this.next[k],t)
    const {x,z,r}=this.current
    this.wall.visible=r>.1
    this.wall.scale.set(r,1,r)
    this.wall.position.set(x,64,z)
    this.wall.material.uniforms.clock.value=this.elapsed
  }
  dispose(){
    this.wall.removeFromParent()
    this.wall.geometry.dispose()
    this.wall.material.dispose()
  }
}
