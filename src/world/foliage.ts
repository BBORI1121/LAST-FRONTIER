import * as T from 'three'
import {Scenery} from './scenery'
import {heightAt,pois,roadDistance,randomSeed} from './terrain'

function geometry(positions:number[],colors:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

// 침엽수 가지를 층마다 다른 길이로 벌려 비대칭 수관을 만든다.
function fir(){
  const rnd=randomSeed(229),p:number[]=[],c:number[]=[]
  const vert=(a:number,h:number,r:number,v:number)=>{
    p.push(Math.sin(a)*r,h,Math.cos(a)*r)
    c.push(v*.81,v,v*.82)
  }
  for(let ring=0;ring<7;ring++){
    const count=13, rad=.219*(1-ring*.11),y=.175+ring*.112
    const spread=Array.from({length:count},()=>.71+rnd()*.36)
    const ays=Array.from({length:count},()=>rnd()*.09)
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count+ring*3,b=a+Math.PI*2/count
      const shade=(.49+rnd()*.34)*(.85+ring*.054)
      vert(a,y+ays[i],rad*spread[i],shade)
      vert(b,y+ays[(i+1)%count],rad*spread[(i+1)%count],shade)
      vert(a,y+(ring===6?.192:.279),0,shade*1.36)
    }
  }
  return geometry(p,c)
}
function tuft(){
  const p:number[]=[],c:number[]=[],rnd=randomSeed(892)
  for(let i=0;i<22;i++){
    const x=rnd()-.5,z=rnd()-.5,h=.15+rnd()*.39,w=.013+rnd()*.016
    p.push(x-w,-.075,z-w,x+w,-.075,z+w,x*1.5,h,z*1.42)
    c.push(.24,.3,.17,.37,.45,.26,1.18,1,.82)
  }
  const g=geometry(p,c)
  const normal=g.attributes.normal
  for(let i=0;i<normal.count;i++)normal.setXYZ(i,0,1,0)
  return g
}

export function forest(s:Scenery){
  const tree=fir(),grass=tuft(),rock=new T.DodecahedronGeometry(1)
  const rnd=s.rng
  const plant=(x:number,z:number,h:number)=>{
    const y=heightAt(x,z),r=.044*h+.08
    s.put(tree,s.mat.rubber,x,y,z,h,h,h,[0x50664c,0x455940,0x5b6f48,0x374d38][Math.floor(rnd()*4)],0,rnd()*6.28)
    s.put(s.pipe,s.mat.stone,x,y+h*.23-.33,z,r,h*.46+.66,r,0x544334)
    s.solid(x,y+h*.32,z,r,h*.64,r)
    s.ao(x,z,h*.66,h*.66)
  }
  for(let i=0;i<2130;i++){
    const x=rnd()*860-430,z=rnd()*860-430
    const y=heightAt(x,z)
    if(y<1.75 || Math.abs(x-131)<33&&Math.abs(z-142)<6 || roadDistance(x,z)<6.5)continue
    if(pois.some((p,k)=>Math.max(Math.abs(p.x-x),Math.abs(p.z-z))<[55,55,26,33,39,36,21,33][k]))continue
    if(rnd()<.19){
      const r=.83+rnd()*2.14
      s.put(rock,s.mat.stone,x,y,z,r,r*.74,r*.81,0x837d6e,rnd(),rnd()*6)
      s.solid(x,y,z,r*1.24,r*1.24,r*1.18)
    }else if(Math.cos(z*.032+x*.054)+Math.sin(x*.071-z*.014)<.96)plant(x,z,5+rnd()*11)
  }
  for(const [x,z,h] of [[-21,-4,14],[-24,-8,9],[-21,-25,18],[16,-23,14],[22,-25,10],
      [18,4,12],[-17,-37,12],[-26,-39,14],[23,-48,18],[-13,8,11],[21,11,9],[-35,-14,13]])plant(x,z,h)
  const blocked=new Set<number>()
  for(const o of s.obstacles){
    if(o.y-o.h/2>heightAt(o.x,o.z)+.5)continue
    for(let i=Math.floor(o.x-o.w/2);i<=o.x+o.w/2;i++)
    for(let j=Math.floor(o.z-o.d/2);j<=o.z+o.d/2;j++)blocked.add(i+j*1100)
  }
  const scatter=(x:number,z:number,r:number,count:number)=>{
    const ays=Array.from({length:count},()=>rnd()*.09)
    for(let i=0;i<count;i++){
      const px=x+(rnd()-.5)*r,pz=z+(rnd()-.5)*r
      if(roadDistance(px,pz)<3.35)continue
      const y=heightAt(px,pz)
      if(y<.62||blocked.has(Math.floor(px)+Math.floor(pz)*1100))continue
      const h=.5+rnd()*.88
      s.put(grass,s.mat.grass,px,y,pz,h,h,h,rnd()>.45?0xb79850:0x788442,0,rnd()*6,0,88)
    }
  }
  for(let i=0;i<1420;i++){
    const x=rnd()*810-405,z=rnd()*810-405
    if(pois.some(p=>Math.abs(p.x-x)<38 && Math.abs(p.z-z)<38))continue
    scatter(x,z,12,8)
  }
  for(const sign of [-1,1]){
    for(let i=-3;i<8;i++)scatter(sign*5.24,-i*5,3.8,33)
    scatter(sign*22,-22,18,100)
  }
}
