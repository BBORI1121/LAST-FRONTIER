import * as T from 'three'
import {Shell} from '../player/equipment'

const charcoal=0x27323a, steel=0x4c606a, body=0x687c83, orange=0xed6423, ivory=0xe0ddc8, dark=0x19212a

/** 기체의 중심축을 따라 단면을 연결하고 완성된 축을 -Z로 돌린다. */
export function transport(){
  const plane=new T.Group()
  const hull=new Shell(false)
  hull.shape(body,[
    [-14,.21,.22,1.53],[-10,.81,.82,1.21],[-5,1.81,1.68,.61],[-2,2.12,2.13,.09],
    [5,2.11,2.13],[8,1.98,2.02],[10,1.74,1.73,-.18],[11.58,1.19,1.06,-.52],[12.45,.41,.57,-.64],[12.6,.12,.28,-.67],
  ],20,.94)
  hull.shape(steel,[[-10.12,.88,.83,1.23],[-9.72,.97,.93,1.19]],20)
  hull.shape(orange,[[-5.62,1.76,1.65,.67],[-4.55,1.94,1.81,.53]],20)
  hull.shape(ivory,[[-4.49,1.94,1.81,.52],[-4.31,1.96,1.84,.49]],20)
  hull.box(steel,0,1.08,1.42,5.4,6.2,1.68,.51)
  hull.box(dark,0,10.44,.65,2.97,1.5,.67,.19,-.45)
  hull.box(body,0,9.98,1.245,2.47,1.47,.22,.1,-.43)
  hull.box(steel,0,10.47,.895,.13,1.8,.41,.05,-.52)
  hull.box(charcoal,0,-10.5,3.71,.55,3.92,6.13,.22,.49)
  hull.box(orange,0,-11.64,5.71,.582,4.31,.67,.1,.02)
  hull.box(ivory,0,-11.97,6.28,.585,4.2,.18,.05,.02)
  hull.box(steel,0,-12.12,6.57,.58,4.01,.44,.14,.04)
  hull.box(dark,0,-12.4,1.38,.77,2.31,.62,.18,.02)
  hull.tube(charcoal,0,1.05,2.31,.12,3.7)
  const rotors:T.Group[]=[]
  for(const s of [-1,1]){
    // 사다리꼴 날개와 표식, 양쪽 꼬리날개
    hull.box(steel,8.4*s,.42,1.46,15.2,4.82,.57,.19,0,-s*.028,-s*.081)
    hull.box(body,8.4*s,-.73,1.5,15.2,3.38,.56,.21,0,-s*.028,-s*.081)
    hull.box(charcoal,s*12,-2.28,1.55,7.96,.62,.33,.12,0,-s*.028,-s*.081)
    hull.box(orange,s*14.4,-.13,1.63,1.15,5.56,.69,.133,0,0,-s*.081)
    hull.box(ivory,s*13.48,-.062,1.62,.29,5.57,.67,.093,0,0,-s*.081)
    hull.box(steel,s*16.4,-.49,1.76,1.15,4.59,.44,.21,0,0,-s*.081)
    hull.box(s===1?0x8bffa6:0xff4746,s*16.88,.59,1.84,.23,1.14,.36,.075)
    for(const d of [-1,1])hull.box(ivory,s*10.96,d*.57,1.84,1.75,.33,.082,0,0,0,-s*d*.68)
    hull.box(body,s*4.05,-10.28,2.02,7.6,2.8,.41,.16,0,0,-s*.23)
    hull.box(orange,s*7.1,-10.97,2.02,.64,2.9,.45,.122,0,0,-s*.23)
    hull.box(steel,s*1.83,1.71,-.92,1.11,9.04,1.35,.51)
    hull.box(dark,s*1.64,9.28,.64,.26,1.4,.71,.09,-.28,0,s*.24)
    for(let j=-2;j<6;j++){
      hull.box(charcoal,s*2.018,j*1.23,.4,.154,.54,.55,.078)
      hull.box(dark,s*2.092,j*1.23,.4,.04,.42,.4,.017)
    }
    for(const x of [5.1,10.25]){
      const z=3.05-.087*x
      hull.tube(charcoal,x*s,z,.98,.926,4.53)
      hull.tube(steel,x*s,z+.89,.98,.98,2.8)
      hull.tube(orange,x*s,z+2.28,.98,.988,.23)
      hull.tube(dark,x*s,z+2.46,.98,.88,.21)
      hull.tube(body,x*s,z+2.86,.98,.38,.87)
      const blades=new Shell(true)
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3
        blades.box(dark,1.24*Math.cos(a),0,1.24*Math.sin(a),2.46,.16,.19,0,0,-a)
        blades.box(ivory,2.38*Math.cos(a),0,2.38*Math.sin(a),.25,.17,.2,0,0,-a)
      }
      const spin=new T.Group()
      const blade=blades.build(spin,new T.MeshStandardMaterial({vertexColors:true,roughness:.57}))
      blade.rotation.x=Math.PI*.5
      spin.position.set(x*s,.98,-z-2.75)
      rotors.push(spin)
      plane.add(spin)
    }
  }
  const mesh=hull.build(plane,new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.23}))
  mesh.rotation.x=-Math.PI/2
  return {plane,rotors}
}

/** 부풀어 오른 셀마다 단면을 따로 그려 낙하산의 주름과 굽은 양 끝을 만든다. */
export function parachute(){
  const canopy=new T.Group()
  const pos:number[]=[],colors:number[]=[],line:T.Vector3[]=[]
  const point=(t:number,v:number,top:boolean)=>{
    const x=(t-5)*.74
    const billow=Math.abs(Math.sin(t*Math.PI))**.55
    const y=6.95-.102*x*x-.112*v*v+(top?.23+billow*.19:-.07*billow)
    return new T.Vector3(x,y,v*1.34+.051*x*x)
  }
  const patch=(color:number,a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3)=>{
    const tone=new T.Color(color)
    for(const p of [a,b,c,c,b,d]){
      pos.push(p.x,p.y,p.z)
      colors.push(tone.r,tone.g,tone.b)
    }
  }
  for(let i=0;i<10;i++) {
    const color=[0,1,8,9].includes(i)?orange:[2,7].includes(i)?ivory:charcoal
    for(let j=0;j<4;j++){
      const t=i+j/4,n=t+.25
      for(let k=-2;k<2;k++){
        const v=k*.5,w=v+.5
        for(const top of [false,true]){
          patch(color,point(t,v,top),point(n,v,top),point(t,w,top),point(n,w,top))
        }
      }
      for(const v of [-1,1])patch(v===1?color:dark,point(t,v,true),point(n,v,true),point(t,v,false),point(n,v,false))
    }
  }
  for(let i=0;i<=10;i+=2){
    for(const v of [-.86,.85]){
      const side=Math.sign(i-5)
      const knot=new T.Vector3(side*.52,2.22,.04)
      line.push(knot,point(i,v,false),knot,new T.Vector3(side*.22,1.42,.04))
    }
  }
  const cloth=new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cloth.computeVertexNormals()
  const sail=new T.Mesh(cloth,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.82}))
  sail.castShadow=true
  canopy.add(sail,new T.LineSegments(new T.BufferGeometry().setFromPoints(line),new T.LineBasicMaterial({color:charcoal})))
  return canopy
}
