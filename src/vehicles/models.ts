import * as T from 'three'

export const specs={
  suv:{name:'테라 SUV',w:2.04,d:4.48,h:1.91,speed:21,thrust:6,yaw:1.22,radius:.436,hz:36},
  car:{name:'벡터 S',w:1.88,d:4.48,h:1.49,speed:26,thrust:7,yaw:1.29,radius:.354,hz:49},
  buggy:{name:'더스트 버기',w:1.92,d:3.56,h:1.62,speed:22,thrust:8.1,yaw:1.61,radius:.435,hz:60},
  bike:{name:'스위프트 바이크',w:.88,d:2.24,h:1.24,speed:28,thrust:9.6,yaw:1.8,radius:.355,hz:85},
  boat:{name:'리프 보트',w:2.16,d:5,h:1.37,speed:16,thrust:4.6,yaw:.88,radius:0,hz:42},
}
export type Kind=keyof typeof specs
const dark=0x20292d,metal=0x53616b,glass=0x193840,seal=0x10191e,white=0xc8c9b9,orange=0xe76626,red=0xcf3021
const unitBox=new T.BoxGeometry().toNonIndexed()
const barrel=new T.CylinderGeometry(.5,.5,1,14).toNonIndexed()
const round=new T.DodecahedronGeometry(.5,0)

// 차체의 고정 부품을 색상 포함 한 개의 지오메트리로 결합하고 회전 부품만 분리한다.
class Parts{
  private p:number[]=[]
  private n:number[]=[]
  private c:number[]=[]
  private add(g:T.BufferGeometry,color:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    const nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),tint=new T.Color(color)
    for(let i=0;i<g.attributes.position.count;i++){
      v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m)
      this.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(nm)
      this.n.push(v.x,v.y,v.z)
      this.c.push(tint.r,tint.g,tint.b)
    }
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){this.add(unitBox,c,x,y,z,w,h,d,rx,ry,rz)}
  tube(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){this.add(barrel,c,x,y,z,w,h,d,rx,ry,rz)}
  oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){this.add(round,c,x,y,z,w,h,d)}
  build(mat:T.Material){
    const geometry=new T.BufferGeometry()
    for(const [name,values] of [['position',this.p],['normal',this.n],['color',this.c]] as const)
      geometry.setAttribute(name,new T.Float32BufferAttribute(values,3))
    const mesh=new T.Mesh(geometry,mat)
    mesh.receiveShadow=mesh.castShadow=true
    return mesh
  }
}
function car(b:Parts,suv:boolean){
  const paint=suv?0x53685f:0x973c29,h=suv?1.17:.94,w=suv?.975:.904,c=suv?.65:.51
  b.box(seal,0,.51,0,w*1.95,.32,4.21)
  b.box(paint,0,h*.73,0,w*2,h*.54,4.28)
  b.box(paint,0,h-.026,-1.57,w*1.93,.16,1.25,-.085)
  b.box(dark,0,h*.78,-2.156,1.08,.31,.055)
  for(let i=-3;i<=3;i++)b.box(metal,i*.136,h*.78,-2.194,.051,.26,.035)
  b.box(white,0,.56,2.17,.52,.135,.04)
  b.box(dark,0,.56,-2.21,.51,.13,.04)
  for(const k of [-1,1]){
    b.box(dark,0,.485,k*2.09,w*2.02,.238,.276)
    b.box(metal,0,.42,k*2.18,w*1.28,.13,.11)
    b.box(white,k*w*.769,.79*h,-2.16,.37,.185,.08)
    b.box(orange,k*w*.923,.79*h,-2.18,.081,.175,.045)
    b.box(red,k*w*.787,h*.796,2.158,.355,.161,.078)
    b.box(metal,k*w,.59,0,.085,.119,2.08)
    b.box(orange,k*w*.997,h*.861,.03,.041,.053,3.94)
    b.box(metal,k*w*.843,h+.07,-.6,.31,.064,.099)
    b.box(dark,k*(w+.058),h+.13,-.6,.242,.15,.21)
    for(const j of [-1,1]){
      b.box(seal,k*w,.816*h,.37+j*.598,.064,.068,.241)
      b.box(dark,k*w*.97,h+.22,.151+j*.58,.07,c*.78,.065)
      b.box(dark,k*w*.974,h*.847,1.43*j,.112,.099,1.022)
    }
  }
  b.box(glass,0,h+c*.44,.38,w*1.782,c*.912,suv?2.61:2.04)
  b.box(glass,0,h+c*.428,-.824,w*1.802,.76,.182,-.6)
  b.box(glass,0,h+c*.441,suv?1.75:1.235,w*1.805,.71,.19,.54)
  b.box(paint,0,h+c,.463,w*1.874,.116,suv?2.65:2.02)
  for(const k of [-1,1]){
    b.box(paint,k*w*.906,h+c*.435,-.805,.101,.786,.145,-.59)
    b.box(dark,k*w*.903,h+c*.412,.264,.085,.691,.115)
    b.box(paint,k*w*.902,h+c*.438,suv?1.716:1.24,.109,.733,.161,.54)
    if(suv){
      b.box(dark,k*.686,h+c+.099,.48,.061,.065,2.26)
      b.box(dark,0,h+c+.123,.39+k*.791,1.66,.058,.091)
    }
  }
  if(suv){
    b.box(seal,0,1.992,-.512,1.47,.114,.15)
    for(let i=-3;i<=3;i++)b.box(white,i*.199,1.997,-.594,.162,.076,.025)
  }
}

function buggy(b:Parts){
  b.box(dark,0,.58,0,1.29,.29,3.1)
  b.box(orange,0,.836,-.995,1.29,.31,1.08,-.22)
  b.box(metal,0,.747,1.07,1.26,.52,.764)
  b.box(orange,0,1.61,.19,1.33,.083,1.09)
  b.box(seal,0,1.45,-.37,1.3,.069,.088)
  for(const k of [-1,1]){
    b.box(dark,k*.607,1.192,-.565,.099,1.02,.092,-.56)
    b.box(dark,k*.607,1.17,.813,.086,1.08,.079,.54)
    b.box(orange,k*.629,.801,.095,.11,.24,1.57)
    b.box(metal,k*.662,1.211,.096,.06,1.32,.073,1.14)
    b.box(dark,k*.299,.935,.435,.507,.64,.171,.22)
    b.tube(white,k*.438,.823,-1.475,.213,.088,.213,Math.PI/2)
    b.tube(dark,0,.417,1.144*k,.143,1.63,.144,0,0,Math.PI/2)
    b.tube(metal,k*.486,.988,1.38,.136,.72,.136)
  }
}

function bike(b:Parts){
  b.box(seal,0,.645,0,.39,.438,1.17)
  b.oval(0x247875,0,.909,-.276,.605,.45,.737)
  b.box(dark,0,.897,.329,.473,.167,.797)
  b.box(0x247875,0,.832,.749,.452,.107,.457,.214)
  b.box(red,0,.813,.953,.237,.087,.056)
  b.tube(white,0,1.023,-.766,.227,.145,.228,Math.PI/2)
  b.tube(dark,0,1.166,-.498,.044,.884,.044,0,0,Math.PI/2)
  for(const k of [-1,1]){
    b.tube(metal,k*.144,.76,-.666,.063,.9,.063,.324)
    b.box(dark,k*.154,.435,.377,.067,.12,.892,.15)
    b.tube(metal,k*.239,.55,.396,.153,.971,.153,1.344)
    b.tube(metal,k*.157,.586,-.084,.394,.185,.394,0,0,Math.PI/2)
    b.tube(dark,k*.37,1.165,-.475,.068,.181,.068,0,0,Math.PI/2)
  }
}

function boat(b:Parts){
  b.box(dark,0,.051,.38,1.85,.507,3.54)
  b.box(white,0,.327,.271,1.721,.13,3.47)
  b.box(metal,0,.694,-.536,1.225,.637,.315)
  b.box(glass,0,1.069,-.584,1.44,.488,.082,-.275)
  b.oval(orange,0,.24,-1.549,2.11,.589,1.85)
  b.box(dark,0,.353,2.146,.538,.97,.481)
  for(const k of [-1,1]){
    b.tube(0xae4023,k*.947,.267,.056,.41,3.92,.44,Math.PI/2)
    b.box(seal,k*.936,.368,.03,.294,.08,3.77)
    b.box(orange,k*.94,.461,.23,.21,.086,3.55)
    b.box(metal,0,.596,.979+k*.556,1.66,.186,.296)
  }
}

export function vehicleModel(kind:Kind){
  const body=new Parts(),root=new T.Group()
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.593,metalness:.273})
  if(kind==='boat')boat(body)
  else if(kind==='buggy')buggy(body)
  else if(kind==='bike')bike(body)
  else car(body,kind==='suv')
  root.add(body.build(mat))
  const b=new Parts(),y=kind==='bike'?.981:kind==='boat'?.794:.759
  b.oval(dark,0,y+.232,.123,.536,.735,.423)
  b.oval(0x435354,0,y+.698,.019,.393,.448,.41)
  b.box(orange,0,y+.698,-.155,.284,.095,.098)
  for(const k of [-1,1]){
    b.box(dark,k*.234,y+.264,-.159,.152,.644,.154,1.23)
    b.box(seal,k*.244,y-.118,-.026,.182,.542,.217,kind==='bike'?.139:.963)
  }
  const rider=b.build(mat)
  rider.visible=false
  root.add(rider)
  const wheels:{pivot:T.Group,mesh:T.Mesh}[]=[]
  if(kind!=='boat'){
    const two=kind==='bike',s=specs[kind],diam=s.radius*2,w=two?.189:.296
    const rim=new Parts(),q=Math.PI/2
    rim.tube(seal,0,0,0,diam,w,diam,0,0,q)
    rim.tube(metal,0,0,0,diam*.624,w+.013,diam*.624,0,0,q)
    rim.tube(dark,0,0,0,diam*.51,w+.028,diam*.51,0,0,q)
    for(let i=0;i<3;i++)rim.box(metal,0,0,0,w+.038,.048,diam*.524,i*Math.PI/3)
    rim.tube(dark,0,0,0,diam*.194,w+.063,diam*.194,0,0,q)
    const wheel=rim.build(mat)
    for(const k of [-1,1])for(const j of two?[0]:[-1,1]){
      const pivot=new T.Group(),mesh=wheel.clone()
      pivot.position.set(j*(s.w/2-.125),s.radius,k*s.d*(two?.337:.318))
      pivot.add(mesh)
      root.add(pivot)
      wheels.push({pivot,mesh})
    }
  }
  return {root,rider,wheels}
}
