import * as T from 'three'

export const pois = [
  {x:0,z:0,name:'베일 항구'}, {x:212,z:-154,name:'해안 신도시'},
  {x:-227,z:-133,name:'설봉 기지'}, {x:-152,z:181,name:'서부 마을'},
  {x:208,z:170,name:'풍차 농장'}, {x:28,z:316,name:'가공 공장'},
  {x:-313,z:72,name:'중계소'}, {x:65,z:-285,name:'연구 단지'},
]
const heights = [2.4,9,56,16,10,5,23,16]
export const waterLevel = 0
export const roads = [[0,1],[0,3],[0,4],[3,6],[6,2],[3,5],[5,4],[4,1],[7,1],[7,2]].map(([a,b])=>({
  ax:pois[a].x,az:pois[a].z,bx:pois[b].x,bz:pois[b].z,
}))
roads.push({ax:0,az:-48,bx:0,bz:77},{ax:-44,az:-32,bx:65,bz:-32})
export function randomSeed(s:number){
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
}
export const clamp = (n:number) => Math.max(0,Math.min(1,n))
const smooth = (n:number) => {const x=clamp(n);return x*x*(3-2*x)}
const bell=(x:number,z:number,r:number)=>Math.exp(-(x*x+z*z)/(r*r))

// 해안선과 산맥을 먼저 만들고 각 지역의 기초 면을 평탄하게 깎는다.
function relief(x:number,z:number){
  const a=Math.atan2(z,x)
  const edge=440 + Math.sin(a*5-.9)*25+Math.cos(a*9)*16+Math.sin(a*16)*11+Math.sin(z*.08)*4-Math.hypot(x,z)
  const ridge=8 + 4*Math.sin(z*.036-x*.023)+3*Math.sin(x*.066)+Math.cos(z*.105)*1.6+Math.sin(z*.22+x*.13)*.5
  let y=ridge+bell(x+224,z+162,126)*(63+Math.sin(x*.09+z*.038)*8)+bell(x+330,z-20,96)*34+
    bell(x-195,z+281,103)*40+bell(x-43,z-205,75)*14
  for(let i=0;i<pois.length;i++){
    const p=pois[i], d=Math.max(Math.abs(x-p.x),Math.abs(z-p.z))
    const extent=[54,53,25,32,38,35,20,32][i]
    y+=(heights[i]-y)*smooth((extent+47-d)/47)
  }
  const harbor=Math.hypot(x+8,(z+152)*.88)-79+Math.sin(x*.085)*5
  const lake=Math.hypot(x-149,z-55)-47+Math.sin(z*.18)*3
  const river=Math.abs(x-148-24*Math.sin(z*.028))-8
  const coast=Math.min(edge,harbor,lake, z>0?river+Math.max(0,55-z)*.5:100,
    z<-156?Math.abs(x+33+19*Math.sin(z*.03))-17+Math.max(0,z+221)*.42:100)
  y=y*smooth((coast+2)/28)+Math.min(0,(coast-2)*.39)
  const bank=smooth((14-Math.abs(z-142))/9)*smooth((12-Math.abs(Math.abs(x-131)-30))/8)
  return y+(9.2-y)*bank
}
export function roadDistance(x:number,z:number){
  let d=Infinity
  for(const {ax,az,bx,bz} of roads){
    const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))
    const u=x-ax-t*dx,v=z-az-t*dz
    d=Math.min(d,u*u+v*v)
  }
  return Math.sqrt(d)
}

// 지형 격자를 한 번만 계산해 렌더링과 충돌·AI가 같은 표면을 사용한다.
const step=2.5, width=400, side=width+1, samples=new Float32Array(side*side)
for(let j=0;j<side;j++) for(let i=0;i<side;i++) {
  const x=i*step-500,z=j*step-500
  samples[j*side+i]=Math.max(-3,relief(x,z))
}
function raw(x:number,z:number){
  const u=clamp((x+500)/1000)*(width-.000001), v=clamp((z+500)/1000)*(width-.000001)
  const i=Math.floor(u),j=Math.floor(v), k=i+j*side, f=u-i,g=v-j
  return f+g<1?samples[k]*(1-f-g)+samples[k+1]*f+samples[k+side]*g:
    samples[k+side+1]*(f+g-1)+samples[k+1]*(1-g)+samples[k+side]*(1-f)
}
export const bridge={x:131,z:142,w:60,d:8,y:9.2}
export function heightAt(x:number,z:number){
  if(Math.abs(z-bridge.z)<=4 && Math.abs(x-bridge.x)<=bridge.w/2)return Math.max(raw(x,z),bridge.y)
  return Math.max(-.52,raw(x,z))
}
export function landAt(x:number,z:number){return heightAt(x,z)>.12}
export function terrainColor(x:number,z:number){
  const y=heightAt(x,z)
  return y<=0?'#244653':y<1?'#958568':y<9?'#59604c':y<17?'#434f40':y<35?'#354a3b':y<54?'#576160':'#838579'
}
export function makeTerrain(scene:T.Scene,noise:T.Texture) {
  const rnd=randomSeed(2452)
  const g=new T.PlaneGeometry(1000,1000,width,width)
  g.rotateX(-Math.PI/2)
  const p=g.attributes.position,colors:number[]=[], c=new T.Color()
  const sand=new T.Color(0xbc9b71),rock=new T.Color(0x827d72),road=new T.Color(0x716961)
  const moss=new T.Color(0x586038), gold=new T.Color(0x9b904f), yard=new T.Color(0x93816a)
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),z=p.getZ(k),y=samples[k]
    p.setY(k,y)
    const slope=Math.hypot(raw(x+1,z)-raw(x-1,z),raw(x,z+1)-raw(x,z-1))*.5
    const port=1-smooth((Math.max(Math.abs(x),Math.abs(z))-36)/16)
    c.copy(moss).lerp(gold,.43+.18*Math.sin(x*.203)+.19*Math.sin(z*.118-x*.041)+.15*rnd())
      .lerp(yard,port).lerp(rock,smooth((slope-.21)*2)).lerp(road,smooth((5-roadDistance(x,z))/2))
      .lerp(sand,smooth(2.3-y)).multiplyScalar(.86+rnd()*.26)
    colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,map:noise,roughness:1})
  // 버퍼를 공유하고 셀의 인덱스만 교체한다. 바깥 변은 항상 같은 간격으로 유지해
  // 상세도가 다른 두 셀 사이에도 틈이 벌어지지 않게 한다.
  const chunks:{x:number,z:number,high:T.Mesh,low:T.Mesh}[]=[]
  const n=50
  for(let j=0;j<width;j+=n)for(let i=0;i<width;i+=n){
    const x=(i+n/2)*step-500,z=(j+n/2)*step-500
    const tile=(stride:number)=>{
      const geo=new T.BufferGeometry()
      for(const key of ['position','normal','color','uv'])geo.setAttribute(key,g.attributes[key])
      const indices:number[]=[]
      const idx=(u:number,v:number)=>(j+v)*side+i+u
      for(let v=0;v<n;v+=stride)for(let u=0;u<n;u+=stride){
        const a=idx(u,v),b=idx(u,v+stride),c=idx(u+stride,v+stride),d=idx(u+stride,v)
        if(stride===1 || u>0 && v>0 && u+stride<n && v+stride<n){
          indices.push(a,b,d,b,c,d)
          continue
        }
        // 먼 셀의 모서리만 부채꼴로 연결해 가까운 고해상도 셀과 공유한다.
        const center=idx(u+(stride>>1),v+(stride>>1))
        const edge=(p:number,q:number,outer:boolean)=>{
          const count=outer?stride:1,step=(q-p)/count
          for(let k=0;k<count;k++)indices.push(center,p+k*step,p+(k+1)*step)
        }
        edge(a,b,u===0)
        edge(b,c,v+stride===n)
        edge(c,d,u+stride===n)
        edge(d,a,v===0)
      }
      geo.setIndex(indices)
      geo.boundingSphere=new T.Sphere(new T.Vector3(x,40,z),104)
      const mesh=new T.Mesh(geo,m)
      mesh.receiveShadow=true
      scene.add(mesh)
      return mesh
    }
    chunks.push({x,z,high:tile(1),low:tile(5)})
  }
  return (x:number,z:number)=>{
    for(const cell of chunks){
      const close=Math.abs(x-cell.x)<170 && Math.abs(z-cell.z)<170
      cell.high.visible=close
      cell.low.visible=!close
    }
  }
}
