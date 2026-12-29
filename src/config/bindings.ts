// 입력을 물리 키에서 기본 동작 코드로 변환한다. 게임 로직은 항상 기본 코드를 받는다.
export const actions=new Map<string,string>([
  ['KeyW','앞으로 이동'],['KeyS','뒤로 이동'],
  ['KeyA','왼쪽 이동'],['KeyD','오른쪽 이동'],
  ['ShiftLeft','달리기 1'],['ShiftRight','달리기 2'],
  ['Space','점프 · 낙하산 · 제동'],['KeyC','앉기'],
  ['KeyZ','엎드리기'],['KeyV','시점 전환'],
  ['KeyQ','왼쪽 기울이기'],['KeyE','오른쪽 기울이기'],
  ['KeyF','강하 · 상호작용'],['Tab','인벤토리'],
  ['KeyM','전술 지도'],['KeyR','재장전'],
  ['KeyB','발사 모드 전환'],['KeyH','구급상자'],
  ['KeyG','연막탄'],['Digit1','첫 번째 무기'],
  ['Digit2','두 번째 무기'],['Digit3','세 번째 무기']
])
const names=new Map([['ShiftLeft','L Shift'],['ShiftRight','R Shift'],['Escape','Esc'],
  ['ArrowUp','↑'],['ArrowDown','↓'],['ArrowLeft','←'],['ArrowRight','→']])
export const choices=[
  ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',c=>'Key'+c),
  ...Array.from('1234567890',c=>'Digit'+c),
  'ShiftLeft','ShiftRight','Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'
]
export function keyName(code:string){
  return names.get(code)??code.replace(/^(Key|Digit)/,'')
}

type Store=Pick<Storage,'getItem'|'setItem'>
const storageKey='lf.keys.v1'
function storage():Store|undefined{
  try{return window.localStorage}catch{return undefined}
}
export class Bindings{
  // 쓰지 않는 키까지 일대일 대응으로 유지해 기존 키가 중복 동작하지 않도록 한다.
  private codes=choices.slice()
  constructor(private store?:Store){
    try{
      const data:unknown=JSON.parse(store?.getItem(storageKey)??'null')
      if(Array.isArray(data)&&data.length===choices.length&&choices.every(k=>data.includes(k))){
        this.codes=data
      }
    }catch{ /* 손상된 설정이면 기본값을 유지한다. */ }
  }
  resolve(physical:string){
    return choices[this.codes.indexOf(physical)]??physical
  }
  physical(action:string){
    return this.codes[choices.indexOf(action)]??action
  }
  assign(action:string,physical:string){
    const old=choices.indexOf(action),next=this.codes.indexOf(physical)
    if(!actions.has(action)||old<0||next<0)return false
    const previous=this.codes[old]
    this.codes[old]=physical
    this.codes[next]=previous
    this.save()
    return true
  }
  reset(){
    this.codes=choices.slice()
    this.save()
  }
  private save(){
    try{this.store?.setItem(storageKey,JSON.stringify(this.codes))}catch{ /* 현재 세션에서는 계속 적용한다. */ }
  }
}

export const bindings=new Bindings(storage())
export const mapKey=(physicalCode:string)=>bindings.resolve(physicalCode)
export const label=(defaultCode:string)=>keyName(bindings.physical(defaultCode))
