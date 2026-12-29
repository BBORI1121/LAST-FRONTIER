import * as T from 'three'
import {Shell} from './equipment'

type Rig={gun:T.Group,muzzle:T.Object3D,grip:T.Object3D}
type Tone=number|string
const rubber=0x171b21,alloy=0x46525d,trim=0x838f94,ink=0x0c1117,plate=0x2a343e
const halfTurn=Math.PI/2
const equipped=new WeakMap<T.Group,{index:number,accent:string,simple:boolean}>()

// 1인칭 카메라의 총기 위치와 확대 배율을 바꾸지 않고도 조준점이 보이도록
// 조준경은 양끝을 막지 않은 다각형 고리로 만든다.
const sightHeight=.123/.65
function sight(s:Shell,accent:Tone,size:number,length:number,z:number){
  const count=s.simple?8:16
  const wall=(r:number,t:number,depth:number,center:number,color:Tone)=>{
    const w=Math.tan(Math.PI/count)*(r*2+t)
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/count
      s.box(color,-Math.sin(a)*r,sightHeight+Math.cos(a)*r,center,w,t,depth,0,0,0,a)
    }
  }
  wall(size,.007,length,z,plate)
  s.box(rubber,0,.145,z,.054,.033,length*.66,.003)
  if(s.simple)return
  wall(size+.002,.009,.014,z+length*.5,rubber)
  wall(size+.001,.009,.006,z-length*.5,accent)
  if(length>.1){
    wall(size+.004,.011,.018,z-length*.39,alloy)
    s.tube(rubber,0,sightHeight+size+.01,z,.018,.023)
    s.tube(alloy,0,sightHeight+size+.022,z,.015,.004)
    s.tube(rubber,size+.01,sightHeight,z,.014,.024,0,halfTurn)
    s.box(accent,0,sightHeight+size+.015,z+.018,.005,.008,.002)
  }
}

function handle(s:Shell,accent:string,pistol=false){
  s.box(rubber,0,-.002,.007,.042,.132,.047,.009,-.23)
  s.box(plate,0,-.064,.022,.047,.018,.059,.004,-.23)
  s.box(rubber,0,.011,-.044,.013,.009,.073,.002)
  s.box(rubber,0,.027,-.075,.013,.039,.011,.003,.32)
  if(!s.simple){
    s.box(alloy,0,.032,-.039,.011,.03,.01,.002,.32)
    s.box(accent,0,-.056,.019,.048,.006,.051,0,-.23)
    for(let j=0;j<5;j++)s.box(pistol?trim:alloy,0,-.042+j*.015,.016-j*.003,.043,.003,.034,0,-.23)
  }
}

function stock(s:Shell,accent:string,end:number,color:Tone,light=false){
  if(light){
    for(const sign of [-1,1])s.box(alloy,sign*.017,.093,end*.59,.011,.016,end*.79,.003)
  }else{
    s.box(plate,0,.091,end*.58,.042,.043,end*.81,.008)
    s.box(color,0,.085,end-.075,.055,.068,.144,.012,-.094)
    s.box(rubber,0,.125,end-.074,.047,.015,.118,.005,-.04)
    if(!s.simple){
      for(let i=0;i<3;i++)s.box(ink,0,.078,end-.035-i*.021,.057,.026,.011,.002,.28)
      s.box(plate,0,.052,end-.056,.041,.035,.121,.005,.24)
    }
  }
  s.box(rubber,0,.086,end,.054,light?.089:.104,.025,.008,-.075)
  s.box(accent,0,.096,end-.016,.051,.058,.008,.002,-.075)
  if(!s.simple){
    for(let i=0;i<5;i++)s.box(plate,0,.052+i*.015,end+.014-i*.001,.037,.007,.006)
  }
}

function barrel(s:Shell,muzzle:T.Object3D,accent:string,start:number,end:number,r:number,len:number){
  s.tube(alloy,0,.101,-(start+end)*.5,.014,end-start,halfTurn)
  s.tube(rubber,0,.101,-end+len*.5,r,len,halfTurn)
  s.tube(accent,0,.101,-end+len-.012,r+.001,.009,halfTurn)
  if(!s.simple){
    s.tube(trim,0,.101,-end,r*.79,.003,halfTurn)
    s.tube(ink,0,.101,-end-.002,r*.58,.004,halfTurn)
    if(len>.08){
      for(let i=0;i<5;i++)s.tube(plate,0,.101,-end+.013+.01*i,r+.001,.005,halfTurn)
    }
  }
  muzzle.position.set(0,.101,-end-.005)
}

function upper(s:Shell,accent:string,color:Tone,length:number){
  const center=.101-length*.5
  s.box(color,0,.09,center,.066,.095,length,.012)
  s.box(plate,0,.14,center,.048,.011,length,.003)
  if(s.simple)return
  s.box(rubber,0,.106,-.017,.069,.027,.116,.005)
  s.box(trim,0,.105,-.043,.07,.016,.051,.003)
  s.box(accent,0,.071,.021,.069,.008,.038)
  for(const z of [.066,-.068,-.131])s.tube(ink,0,.06,z,.005,.068,0,halfTurn)
  for(let i=.097;i>.11-length;i-=.021)s.box(alloy,0,.149,i,.044,.008,.012)
}

function magazine(s:Shell,z:number,length:number,depth:number,angle:number){
  s.box(rubber,0,.058-length*.5,z,.046,length,depth,.007,angle)
  const end=.058-length
  s.box(alloy,0,end,z+Math.sin(angle)*length*.5,.051,.018,depth+.006,.004,angle)
  if(!s.simple){
    for(let i=-1;i<=1;i++)s.box(plate,0,.052-length*.5,z+i*depth*.25,.047,length*.65,.006,0,angle)
  }
}

function pistol(s:Shell,accent:string,rig:Rig){
  handle(s,accent,true)
  s.box(plate,0,.062,-.074,.05,.042,.239,.008)
  s.box(trim,0,.102,-.077,.049,.051,.257,.008)
  s.box(rubber,0,.106,.045,.052,.042,.025,.004)
  s.box(rubber,0,.079,-.156,.053,.014,.085,.003)
  s.box(alloy,0,.043,-.15,.036,.018,.077,.004)
  s.tube(ink,0,.101,-.206,.014,.012,halfTurn)
  s.box(accent,0,.103,-.168,.05,.046,.012,.002)
  s.box(rubber,0,.137,-.185,.009,.022,.013)
  s.box(accent,0,.144,-.178,.006,.009,.003)
  for(const side of [-1,1]){
    s.box(plate,side*.018,.136,.022,.016,.029,.023,.003)
    s.box(accent,side*.017,.145,.035,.007,.007,.005)
  }
  if(!s.simple){
    for(let i=0;i<5;i++)s.box(plate,0,.1,.023-i*.011,.05,.032,.006,0,.2)
    s.box(ink,0,.128,-.068,.029,.004,.049)
    s.box(alloy,0,.131,-.068,.019,.004,.04)
    s.box(rubber,0,.061,-.017,.057,.015,.026,.003)
  }
  rig.muzzle.position.set(0,.101,-.215)
  rig.grip.position.set(-.048,-.003,-.031)
}

function carbine(s:Shell,accent:string,rig:Rig,compact:boolean){
  const color=compact?0x6e7d77:alloy
  stock(s,accent,compact?.244:.307,color,compact)
  upper(s,accent,color,compact?.273:.309)
  magazine(s,compact?-.099:-.119,compact?.217:.166,compact?.052:.079,compact?-.095:.181)
  const end=compact?.299:.405
  s.box(rubber,0,.1,-end+.087,.065,.075,.179,.01)
  s.box(accent,0,.1,-end+.024,.067,.077,.012,.003)
  const gripZ=compact?-.203:-.264
  s.box(plate,0,.038,gripZ,.042,.093,.048,.009,-.21)
  rig.grip.position.set(0,.037,gripZ)
  if(!s.simple){
    for(let i=0;i<7;i++){
      s.box(alloy,0,.103,-end+.048+i*.018,.068,.048,.008)
      s.box(ink,0,.116,-end+.05+i*.018,.069,.013,.006)
    }
    s.box(plate,0,.145,-end+.024,.025,.026,.019)
  }
  barrel(s,rig.muzzle,accent,end-.012,compact?.417:.71,compact?.024:.028,compact?.056:.152)
  sight(s,accent,compact?.034:.036,compact?.046:.074,compact?-.044:-.022)
}

function marksman(s:Shell,accent:string,rig:Rig,sniper:boolean){
  const color=sniper?0xadbac2:0x927e65
  stock(s,accent,.319,color)
  upper(s,accent,color,.328)
  magazine(s,-.119,sniper?.103:.147,.081,.03)
  const front=sniper?.535:.466
  s.box(color,0,.105,-front*.5-.099,.065,.07,front-.186,.009)
  s.box(plate,0,.073,-front*.5-.116,.068,.02,front-.227,.003)
  s.box(rubber,0,.088,-front+.01,.074,.08,.04,.007)
  s.box(accent,0,.103,-front+.04,.068,.079,.012,.003)
  rig.grip.position.set(0,.06,-.285)
  if(!s.simple){
    for(let i=.244;i<front-.06;i+=.027){
      s.box(plate,0,.108,-i,.068,.03,.016,.004,-.18)
      s.box(ink,0,.11,-i,.069,.017,.009)
    }
    for(let i=0;i<4;i++)s.box(rubber,0,.077,-front*.5+.001-i*.023,.069,.024,.008)
  }
  if(sniper){
    s.tube(alloy,.051,.097,.015,.008,.063,0,halfTurn)
    s.tube(rubber,.084,.097,.015,.018,.047,halfTurn)
    for(const side of [-1,1]){
      s.box(plate,side*.034,.043,-.493,.023,.074,.031,.005)
      s.box(rubber,side*.035,.032,-.575,.021,.021,.194,.004)
    }
  }
  barrel(s,rig.muzzle,accent,front-.018,sniper?.944:.775,sniper?.029:.023,sniper?.163:.065)
  sight(s,accent,sniper?.046:.039,sniper?.226:.137,-.038)
}

function shotgun(s:Shell,accent:string,rig:Rig){
  const wood=0x875038
  stock(s,accent,.315,wood)
  upper(s,accent,plate,.282)
  s.tube(rubber,0,.063,-.376,.021,.433,halfTurn)
  s.tube(alloy,0,.101,-.403,.022,.489,halfTurn)
  s.tube(ink,0,.101,-.648,.017,.005,halfTurn)
  s.tube(accent,0,.101,-.592,.023,.023,halfTurn)
  s.box(wood,0,.055,-.307,.072,.058,.199,.009)
  s.box(plate,0,.078,-.568,.047,.066,.024,.008)
  s.box(accent,0,.133,-.616,.008,.024,.018,.003)
  for(const side of [-1,1])s.box(alloy,side*.022,.154,.036,.009,.029,.015)
  if(!s.simple){
    for(let i=0;i<9;i++)s.box(0x512c23,0,.056,-.232-i*.018,.074,.059,.008,.003)
    for(let i=0;i<4;i++){
      s.tube(0xb93225,-.041,.086,-.147+i*.023,.011,.064)
      s.tube(0xbfa564,-.041,.06,-.147+i*.023,.012,.012)
    }
  }
  rig.muzzle.position.set(0,.101,-.652)
  rig.grip.position.set(0,.043,-.298)
}

/** 총 본체만 교체해 애니메이션과 총구 효과에서 쓰는 기준점은 그대로 유지한다. */
export function equipVariant(rig:Rig,index:number,accent:string,simple=false){
  const {gun}=rig,previous=equipped.get(gun)
  if(previous&&previous.index===index&&previous.accent===accent&&previous.simple===simple)return
  const shell=new Shell(simple)
  if(index===5)pistol(shell,accent,rig)
  else{
    handle(shell,accent)
    if(index===4)shotgun(shell,accent,rig)
    else if(index===2||index===3)marksman(shell,accent,rig,index===3)
    else carbine(shell,accent,rig,index===1)
  }
  // 모델마다 본체가 단일 메시이므로 재질은 계속 사용하고 구형 정점 버퍼만 해제한다.
  const old=gun.children.find((o):o is T.Mesh=>o instanceof T.Mesh)
  const material=old?.material??new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.4})
  if(old){
    old.removeFromParent()
    old.geometry.dispose()
  }
  shell.build(gun,Array.isArray(material)?material[0]:material)
  equipped.set(gun,{index,accent,simple})
}
